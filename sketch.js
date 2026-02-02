/**
 * FLOCON GÉNÉRATIF AUTONOME
 * Un organisme graphique vivant en mutation permanente
 * 
 * Architecture POO :
 * - Classe Branche : structure récursive avec mutations autonomes
 * - Classe Flocon : orchestration de la symétrie radiale
 * 
 * Le flocon évolue de manière entièrement autonome, sans contrôle utilisateur.
 */

// ============================================
// CONFIGURATION GLOBALE
// ============================================

const CONFIG = {
    canvasSize: 600,

    // Paramètres de structure
    nombreAxesInitial: 6,
    profondeurMax: 3,          // Profondeur maximale de récursion

    // Paramètres de mutation
    mutationSpeed: 0.0008,      // Vitesse globale des mutations
    lerpSpeed: 0.015,           // Vitesse d'interpolation vers les cibles

    // Palette de couleurs (HSB - spectre complet)
    palette: {
        hueMin: 0,              // Début du spectre
        hueMax: 360,            // Fin du spectre
        satMin: 40,
        satMax: 80,
        briMin: 60,
        briMax: 100
    },

    // Fond
    backgroundColor: '#050508'
};

// Instance principale du flocon
let flocon;

// Bibliothèque des flocons capturés
let bibliotheque = [];
let floconCounter = 0;

// Multiplicateur de vitesse (contrôlé par le slider)
let speedMultiplier = 1.0;

// Mode automatique (mutations autonomes)
let autoMode = true;

// Valeurs manuelles des paramètres (utilisées quand autoMode = false)
let manualParams = {
    axes: 6,
    subBranches: 3,
    longueur: 150,
    angle: 0,
    teinte: 220,
    saturation: 60,
    rotation: 0
};

// Références aux éléments DOM des sliders
let paramSliders = {};
let paramValues = {};

// ============================================
// CLASSE BRANCHE (RÉCURSIVE)
// ============================================

/**
 * Représente une branche du flocon avec structure récursive.
 * Chaque branche peut contenir des sous-branches, elles-mêmes récursives.
 */
class Branche {
    /**
     * @param {number} profondeur - Niveau de profondeur (0 = branche principale)
     * @param {number} longueurBase - Longueur de référence
     * @param {number} index - Index de la branche parmi ses siblings
     */
    constructor(profondeur = 0, longueurBase = 150, index = 0) {
        this.profondeur = profondeur;
        this.index = index;

        // === PARAMÈTRES MORPHOLOGIQUES ===
        this.longueur = longueurBase * pow(0.55, profondeur);    // Diminue avec la profondeur
        this.longueurActuelle = 0;                                // Pour la croissance
        this.epaisseur = map(profondeur, 0, CONFIG.profondeurMax, 2.5, 0.8);

        // === PARAMÈTRES ANGULAIRES ===
        this.angle = 0;                           // Angle de la branche par rapport au parent
        this.angleBase = 0;                       // Angle de base (avant mutation)

        // === PARAMÈTRES CHROMATIQUES (palette froide) ===
        this.teinte = random(CONFIG.palette.hueMin, CONFIG.palette.hueMax);
        this.saturation = random(CONFIG.palette.satMin, CONFIG.palette.satMax);
        this.luminosite = map(profondeur, 0, CONFIG.profondeurMax,
            CONFIG.palette.briMax, CONFIG.palette.briMin);
        this.opacite = map(profondeur, 0, CONFIG.profondeurMax, 220, 100);

        // === PARAMÈTRES DE MUTATION ===
        // Offsets temporels uniques pour chaque branche (variation organique)
        this.timeOffset = random(1000);
        this.mutationAmplitude = random(0.8, 1.2);

        // === CIBLES DE MUTATION ===
        // Valeurs vers lesquelles les paramètres évoluent progressivement
        this.cibles = {
            longueur: this.longueur,
            angle: this.angle,
            teinte: this.teinte,
            saturation: this.saturation
        };

        // === SOUS-BRANCHES (structure récursive) ===
        this.sousBranches = [];
        this.nombreSousBranchesCible = 0;
        this.nombreSousBranchesActuel = 0;

        // Initialiser les sous-branches si pas à la profondeur max
        if (profondeur < CONFIG.profondeurMax) {
            this.initialiserSousBranches();
        }

        // État de croissance
        this.croissanceComplete = false;
    }

    /**
     * Initialise les sous-branches de manière récursive
     */
    initialiserSousBranches() {
        const nombreInitial = floor(random(2, 5));
        this.nombreSousBranchesCible = nombreInitial;
        this.nombreSousBranchesActuel = nombreInitial;

        for (let i = 0; i < nombreInitial; i++) {
            this.creerSousBranche(i);
        }
    }

    /**
     * Crée une sous-branche à un index donné
     */
    creerSousBranche(index) {
        const nouvelleBranche = new Branche(
            this.profondeur + 1,
            this.longueur,
            index
        );

        // Position et angle initial de la sous-branche
        const t = (index + 1) / (this.nombreSousBranchesActuel + 1);
        nouvelleBranche.positionT = t;  // Position relative le long de la branche parente
        nouvelleBranche.angleBase = (random() > 0.5 ? 1 : -1) * random(PI / 6, PI / 3);
        nouvelleBranche.angle = nouvelleBranche.angleBase;
        nouvelleBranche.cibles.angle = nouvelleBranche.angleBase;

        this.sousBranches.push(nouvelleBranche);
    }

    /**
     * Met à jour la branche et ses sous-branches
     * Gère la croissance progressive et l'interpolation vers les cibles
     */
    update() {
        const t = (frameCount + this.timeOffset) * CONFIG.mutationSpeed * speedMultiplier;

        // === CROISSANCE PROGRESSIVE ===
        if (this.longueurActuelle < this.cibles.longueur) {
            const vitesseCroissance = 0.01 * (1 + this.profondeur * 0.5) * speedMultiplier;
            this.longueurActuelle += this.cibles.longueur * vitesseCroissance;

            if (this.longueurActuelle >= this.cibles.longueur) {
                this.longueurActuelle = this.cibles.longueur;
                this.croissanceComplete = true;
            }
        }

        // === INTERPOLATION VERS LES CIBLES ===
        const lerpSpd = CONFIG.lerpSpeed * speedMultiplier;
        this.longueur = lerp(this.longueur, this.cibles.longueur, lerpSpd);
        this.angle = lerp(this.angle, this.cibles.angle, lerpSpd * 0.5);
        this.teinte = lerp(this.teinte, this.cibles.teinte, lerpSpd * 0.3);
        this.saturation = lerp(this.saturation, this.cibles.saturation, lerpSpd * 0.3);

        // Ajuster la longueur actuelle si la cible diminue
        if (this.longueurActuelle > this.cibles.longueur) {
            this.longueurActuelle = lerp(this.longueurActuelle, this.cibles.longueur, lerpSpd);
        }

        // === MISE À JOUR DES SOUS-BRANCHES ===
        for (const sousBranche of this.sousBranches) {
            sousBranche.update();
        }

        // Gestion de l'apparition/disparition de sous-branches
        this.gererNombreSousBranches();
    }

    /**
     * Gère l'apparition et la disparition progressive des sous-branches
     */
    gererNombreSousBranches() {
        const diff = this.nombreSousBranchesCible - this.sousBranches.length;

        if (diff > 0 && this.profondeur < CONFIG.profondeurMax) {
            // Ajouter une sous-branche progressivement
            if (random() < 0.005) {
                this.creerSousBranche(this.sousBranches.length);
            }
        } else if (diff < 0 && this.sousBranches.length > 0) {
            // Retirer une sous-branche progressivement (rétracter d'abord)
            const derniere = this.sousBranches[this.sousBranches.length - 1];
            derniere.cibles.longueur = 0;

            if (derniere.longueurActuelle < 2) {
                this.sousBranches.pop();
            }
        }
    }

    /**
     * Applique des mutations douces et continues
     * Les mutations modifient les CIBLES, pas les valeurs directes
     */
    mutate() {
        const t = (frameCount + this.timeOffset) * CONFIG.mutationSpeed * this.mutationAmplitude * speedMultiplier;

        // === MUTATION DE LONGUEUR ===
        // Oscillation douce autour de la longueur de base
        const longueurBase = 150 * pow(0.55, this.profondeur);
        const variationLongueur = noise(t * 0.5, this.index) * 0.4 - 0.2;  // ±20%
        this.cibles.longueur = longueurBase * (1 + variationLongueur);

        // === MUTATION ANGULAIRE ===
        // L'angle oscille autour de l'angle de base
        const variationAngle = (noise(t * 0.3, this.index + 100) - 0.5) * PI / 4;
        this.cibles.angle = this.angleBase + variationAngle;

        // === MUTATION CHROMATIQUE ===
        // La teinte dérive lentement dans la palette froide
        const deriveTeinte = noise(t * 0.2, this.index + 200) *
            (CONFIG.palette.hueMax - CONFIG.palette.hueMin);
        this.cibles.teinte = CONFIG.palette.hueMin + deriveTeinte;

        // La saturation varie légèrement
        const deriveSaturation = noise(t * 0.25, this.index + 300) *
            (CONFIG.palette.satMax - CONFIG.palette.satMin);
        this.cibles.saturation = CONFIG.palette.satMin + deriveSaturation;

        // === MUTATION STRUCTURELLE ===
        // Le nombre de sous-branches évolue lentement
        if (this.profondeur < CONFIG.profondeurMax && random() < 0.001 * speedMultiplier) {
            const variation = random() > 0.5 ? 1 : -1;
            this.nombreSousBranchesCible = constrain(
                this.nombreSousBranchesCible + variation,
                1,
                5 - this.profondeur  // Moins de sous-branches en profondeur
            );
        }

        // === PROPAGER LES MUTATIONS AUX SOUS-BRANCHES ===
        for (const sousBranche of this.sousBranches) {
            sousBranche.mutate();
        }
    }

    /**
     * Dessine la branche et ses sous-branches récursivement
     * La branche est dessinée depuis l'origine (0, 0) vers le haut (-Y)
     */
    display() {
        const longueur = this.longueurActuelle;
        if (longueur < 2) return;  // Ne pas dessiner si trop court

        push();

        // Rotation de la branche
        rotate(this.angle);

        // === DESSIN DE LA BRANCHE ===
        colorMode(HSB, 360, 100, 100, 255);
        stroke(this.teinte, this.saturation, this.luminosite, this.opacite);
        strokeWeight(this.epaisseur);
        noFill();

        // Ligne de la branche avec légère courbure
        this.dessinerLigne(longueur);

        // === DESSIN DES SOUS-BRANCHES ===
        for (const sousBranche of this.sousBranches) {
            // Calculer la position de la sous-branche sur la branche parente
            const posY = -sousBranche.positionT * longueur;

            // Ne dessiner que si la croissance a atteint ce point
            if (this.longueurActuelle >= abs(posY) * 0.8) {
                push();
                translate(0, posY);
                sousBranche.display();
                pop();
            }
        }

        // Extrémité de la branche (petit cercle)
        if (this.profondeur === 0) {
            noStroke();
            fill(this.teinte, this.saturation * 0.8, this.luminosite, this.opacite);
            circle(0, -longueur, this.epaisseur * 1.8);
        }

        pop();
    }

    /**
     * Dessine la ligne de la branche avec une légère ondulation
     */
    dessinerLigne(longueur) {
        const segments = 12;
        const t = (frameCount + this.timeOffset) * 0.01;

        beginShape();
        for (let i = 0; i <= segments; i++) {
            const ratio = i / segments;
            const y = -ratio * longueur;

            // Légère ondulation organique
            const ondulation = sin(ratio * PI * 2 + t) *
                this.epaisseur * 0.5 *
                sin(ratio * PI);  // Plus fort au milieu

            curveVertex(ondulation, y);
        }
        endShape();
    }
}

// ============================================
// CLASSE FLOCON
// ============================================

/**
 * Orchestre la création du flocon par duplication radiale.
 * Contient une seule instance de Branche et gère la symétrie.
 */
class Flocon {
    constructor() {
        // Instance unique de la branche principale
        this.branche = new Branche(0, 150, 0);

        // Nombre d'axes de symétrie
        this.nombreAxes = CONFIG.nombreAxesInitial;
        this.nombreAxesCible = CONFIG.nombreAxesInitial;
        this.nombreAxesMax = 16;  // Maximum possible d'axes

        // Échelles individuelles pour chaque axe (pour animation d'apparition/disparition)
        this.axesScales = [];
        for (let i = 0; i < this.nombreAxesMax; i++) {
            this.axesScales[i] = i < this.nombreAxes ? 1.0 : 0.0;
        }

        // Position centrale
        this.centreX = CONFIG.canvasSize / 2;
        this.centreY = CONFIG.canvasSize / 2;

        // Rotation lente du flocon entier
        this.rotationGlobale = 0;
        this.vitesseRotation = 0.0003;

        // Offset temporel pour les mutations du nombre d'axes
        this.timeOffset = random(1000);
    }

    /**
     * Met à jour l'état du flocon
     */
    update() {
        // Rotation lente globale
        this.rotationGlobale += this.vitesseRotation * speedMultiplier;

        // Mutation du nombre d'axes (très lente)
        this.muterNombreAxes();

        // Interpolation du nombre d'axes
        this.nombreAxes = lerp(this.nombreAxes, this.nombreAxesCible, 0.01 * speedMultiplier);

        // Mise à jour des échelles individuelles des axes
        const axesCible = Math.round(this.nombreAxesCible);
        const lerpSpd = 0.03 * speedMultiplier;

        for (let i = 0; i < this.nombreAxesMax; i++) {
            if (i < axesCible) {
                // Cet axe doit apparaître (grandir depuis le centre)
                this.axesScales[i] = lerp(this.axesScales[i], 1.0, lerpSpd);
            } else {
                // Cet axe doit disparaître (rétrécir vers le centre)
                this.axesScales[i] = lerp(this.axesScales[i], 0.0, lerpSpd);
            }
        }

        // Mutations de la branche
        this.branche.mutate();

        // Mise à jour de la branche
        this.branche.update();
    }

    /**
     * Fait évoluer lentement le nombre d'axes de symétrie
     */
    muterNombreAxes() {
        const t = (frameCount + this.timeOffset) * 0.0002 * speedMultiplier;

        // Changement occasionnel du nombre d'axes
        if (random() < 0.0005 * speedMultiplier) {
            const variation = random() > 0.5 ? 1 : -1;
            this.nombreAxesCible = constrain(
                Math.round(this.nombreAxesCible + variation),
                4,
                12
            );
        }
    }

    /**
     * Dessine le flocon par duplication radiale avec animation d'échelle
     */
    display() {
        push();
        translate(this.centreX, this.centreY);
        rotate(this.rotationGlobale);

        // Calculer le nombre max d'axes à dessiner (ceux avec une échelle > 0)
        let maxAxesToDraw = 0;
        for (let i = 0; i < this.nombreAxesMax; i++) {
            if (this.axesScales[i] > 0.01) maxAxesToDraw = i + 1;
        }

        // Angle basé sur le nombre cible pour un espacement régulier
        const angleStep = TWO_PI / Math.max(Math.round(this.nombreAxesCible), 3);

        // Duplication radiale de la branche avec échelle individuelle
        for (let i = 0; i < maxAxesToDraw; i++) {
            const axeScale = this.axesScales[i];
            if (axeScale < 0.01) continue;  // Ne pas dessiner si trop petit

            push();
            rotate(i * angleStep);

            // Appliquer l'échelle depuis le centre (effet de croissance/rétraction)
            scale(axeScale, axeScale);

            // Dessiner la branche
            this.branche.display();

            // Dessiner le reflet (symétrie axiale)
            scale(-1, 1);
            this.branche.display();

            pop();
        }

        // Centre du flocon
        this.dessinerCentre();

        pop();
    }

    /**
     * Dessine le centre décoratif du flocon
     */
    dessinerCentre() {
        colorMode(HSB, 360, 100, 100, 255);

        // Cercle central avec couleur de la branche principale
        noFill();
        stroke(this.branche.teinte, this.branche.saturation * 0.6, 90, 180);
        strokeWeight(1.5);
        circle(0, 0, 15);

        // Point central
        fill(this.branche.teinte, this.branche.saturation * 0.4, 95, 220);
        noStroke();
        circle(0, 0, 5);
    }
}

// ============================================
// FONCTIONS P5.JS
// ============================================

function setup() {
    // Création du canvas dans le conteneur HTML
    const canvas = createCanvas(CONFIG.canvasSize, CONFIG.canvasSize);
    canvas.parent('sketch-container');

    // Initialisation du flocon
    flocon = new Flocon();
    floconCounter++;

    // Configuration du rendu
    smooth();
    colorMode(HSB, 360, 100, 100, 255);

    // Initialiser les contrôles
    initControls();
}

/**
 * Initialise tous les contrôles et écouteurs
 */
function initControls() {
    // Bouton stocker
    const storeBtn = document.getElementById('store-btn');
    if (storeBtn) {
        storeBtn.addEventListener('click', stockerFlocon);
    }

    // Bouton générer nouveau
    const generateBtn = document.getElementById('generate-btn');
    if (generateBtn) {
        generateBtn.addEventListener('click', genererNouveau);
    }

    // Slider de vitesse
    const speedSlider = document.getElementById('speed-slider');
    if (speedSlider) {
        paramSliders.speed = speedSlider;
        paramValues.speed = document.getElementById('val-speed');
        speedSlider.addEventListener('input', (e) => {
            speedMultiplier = map(parseFloat(e.target.value), 0, 100, 0.1, 3.0);
            if (paramValues.speed) {
                paramValues.speed.textContent = speedMultiplier.toFixed(1) + 'x';
            }
        });
        speedMultiplier = map(parseFloat(speedSlider.value), 0, 100, 0.1, 3.0);
    }

    // Checkbox mode automatique
    const autoCheckbox = document.getElementById('param-auto');
    if (autoCheckbox) {
        autoCheckbox.addEventListener('change', (e) => {
            autoMode = e.target.checked;
        });
    }

    // Sliders de paramètres - toujours appliquer les changements manuels
    setupParamSlider('param-axes', 'val-axes', 'axes', (v) => {
        manualParams.axes = Math.round(v);
        flocon.nombreAxesCible = manualParams.axes;
    });

    setupParamSlider('param-subbranches', 'val-subbranches', 'subBranches', (v) => {
        manualParams.subBranches = Math.round(v);
        setSubBranchesRecursive(flocon.branche, manualParams.subBranches);
    });

    setupParamSlider('param-longueur', 'val-longueur', 'longueur', (v) => {
        manualParams.longueur = v;
        flocon.branche.cibles.longueur = v;
    });

    setupParamSlider('param-angle', 'val-angle', 'angle', (v) => {
        manualParams.angle = v;
        flocon.branche.cibles.angle = radians(v);
    }, (v) => Math.round(v) + '°');

    setupParamSlider('param-teinte', 'val-teinte', 'teinte', (v) => {
        manualParams.teinte = v;
        setTeinteRecursive(flocon.branche, v);
    });

    setupParamSlider('param-saturation', 'val-saturation', 'saturation', (v) => {
        manualParams.saturation = v;
        setSaturationRecursive(flocon.branche, v);
    });

    setupParamSlider('param-rotation', 'val-rotation', 'rotation', (v) => {
        manualParams.rotation = v;
        flocon.rotationGlobale = radians(v * 3.6);
    }, (v) => Math.round(v * 3.6) + '°');
}

/**
 * Configure un slider de paramètre
 */
function setupParamSlider(sliderId, valueId, paramKey, onChange, formatValue) {
    const slider = document.getElementById(sliderId);
    const valueSpan = document.getElementById(valueId);

    if (slider) {
        paramSliders[paramKey] = slider;
        paramValues[paramKey] = valueSpan;

        slider.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            onChange(val);
            if (valueSpan) {
                valueSpan.textContent = formatValue ? formatValue(val) : Math.round(val);
            }
        });
    }
}

/**
 * Met à jour récursivement le nombre de sous-branches
 */
function setSubBranchesRecursive(branche, n) {
    branche.nombreSousBranchesCible = n;
    for (const sub of branche.sousBranches) {
        setSubBranchesRecursive(sub, Math.max(1, n - 1));
    }
}

/**
 * Met à jour récursivement la teinte (valeur actuelle + cible)
 */
function setTeinteRecursive(branche, teinte) {
    branche.teinte = teinte;          // Valeur actuelle
    branche.cibles.teinte = teinte;    // Cible
    for (const sub of branche.sousBranches) {
        setTeinteRecursive(sub, teinte);
    }
}

/**
 * Met à jour récursivement la saturation (valeur actuelle + cible)
 */
function setSaturationRecursive(branche, saturation) {
    branche.saturation = saturation;          // Valeur actuelle
    branche.cibles.saturation = saturation;    // Cible
    for (const sub of branche.sousBranches) {
        setSaturationRecursive(sub, saturation);
    }
}

function draw() {
    // Fond sombre
    background(CONFIG.backgroundColor);

    // Mise à jour et affichage du flocon
    flocon.update();
    flocon.display();

    // Mettre à jour les valeurs affichées des sliders (mode temps réel)
    updateSliderDisplays();
}

/**
 * Met à jour l'affichage des valeurs des sliders en temps réel
 */
function updateSliderDisplays() {
    if (autoMode) {
        // Mettre à jour les sliders avec les valeurs actuelles
        updateSliderValue('axes', Math.round(flocon.nombreAxes));
        updateSliderValue('subBranches', Math.round(flocon.branche.nombreSousBranchesCible));
        updateSliderValue('longueur', Math.round(flocon.branche.longueur));
        updateSliderValue('angle', Math.round(degrees(flocon.branche.angle)), (v) => v + '°');
        updateSliderValue('teinte', Math.round(flocon.branche.teinte));
        updateSliderValue('saturation', Math.round(flocon.branche.saturation));
        updateSliderValue('rotation', Math.round(degrees(flocon.rotationGlobale) / 3.6) % 100, (v) => Math.round(v * 3.6) + '°');
    }

    // Toujours mettre à jour la vitesse
    if (paramValues.speed) {
        paramValues.speed.textContent = speedMultiplier.toFixed(1) + 'x';
    }
}

/**
 * Met à jour un slider et son affichage de valeur
 */
function updateSliderValue(key, value, formatFn) {
    if (paramSliders[key] && autoMode) {
        paramSliders[key].value = value;
    }
    if (paramValues[key]) {
        paramValues[key].textContent = formatFn ? formatFn(value) : value;
    }
}

/**
 * Capture le flocon actuel dans la bibliothèque
 */
/**
 * Capture le flocon actuel dans la bibliothèque
 */
function stockerFlocon() {
    // Capturer le canvas actuel
    const imageData = canvas.toDataURL('image/png');

    // Capturer les paramètres actuels
    const currentParams = {
        axes: Math.round(flocon.nombreAxes),
        subBranches: Math.round(flocon.branche.nombreSousBranchesCible),
        longueur: flocon.branche.longueur,
        angle: degrees(flocon.branche.angle),
        teinte: flocon.branche.teinte,
        saturation: flocon.branche.saturation,
        rotation: (degrees(flocon.rotationGlobale) / 3.6) % 100, // Valeur slider 0-100
        speed: speedMultiplier
    };

    // Stocker dans la bibliothèque
    bibliotheque.push({
        id: floconCounter,
        image: imageData,
        timestamp: Date.now(),
        params: currentParams
    });

    // Mettre à jour l'affichage de la bibliothèque
    mettreAJourBibliotheque();
}

/**
 * Génère un nouveau flocon
 */
function genererNouveau() {
    flocon = new Flocon();
    floconCounter++;
}

/**
 * Met à jour l'affichage de la bibliothèque dans le DOM
 */
function mettreAJourBibliotheque() {
    const grid = document.getElementById('library-grid');
    const emptyMsg = document.getElementById('library-empty');

    if (!grid) return;

    // Cacher le message "vide" s'il y a des éléments
    if (emptyMsg && bibliotheque.length > 0) {
        emptyMsg.style.display = 'none';
    }

    // Nettoyer et reconstruire la grille (plus simple pour gérer les index/params)
    grid.innerHTML = '';

    // Afficher du plus récent au plus ancien
    bibliotheque.slice().reverse().forEach(item => {
        const div = document.createElement('div');
        div.className = 'library-item';
        div.innerHTML = `
            <img src="${item.image}" alt="Flocon #${item.id}">
            <span class="library-item-number">#${item.id}</span>
        `;

        // Clic pour recharger les paramètres
        div.addEventListener('click', () => chargerFlocon(item.params));

        grid.appendChild(div);
    });
}

/**
 * Recharge un flocon à partir de ses paramètres conservés
 */
function chargerFlocon(params) {
    if (!params) return;

    // Désactiver le mode auto pour stabiliser le flocon chargé
    autoMode = false;
    const autoCheckbox = document.getElementById('param-auto');
    if (autoCheckbox) autoCheckbox.checked = false;

    // Mettre à jour les paramètres manuels
    manualParams = { ...params };

    // Appliquer au flocon actuel
    flocon.nombreAxesCible = params.axes;
    flocon.nombreAxes = params.axes; // Application immédiate

    // Appliquer à la branche
    flocon.branche.cibles.longueur = params.longueur;
    flocon.branche.longueur = params.longueur;

    flocon.branche.cibles.angle = radians(params.angle);
    flocon.branche.angle = radians(params.angle);

    setTeinteRecursive(flocon.branche, params.teinte);
    setSaturationRecursive(flocon.branche, params.saturation);
    setSubBranchesRecursive(flocon.branche, params.subBranches);

    // Rotation
    flocon.rotationGlobale = radians(params.rotation * 3.6);

    // Vitesse
    speedMultiplier = params.speed;
    const speedSlider = document.getElementById('speed-slider');
    if (speedSlider) speedSlider.value = map(speedMultiplier, 0.1, 3.0, 0, 100);

    // Mettre à jour tous les sliders de l'interface
    updateSliderValue('axes', params.axes);
    updateSliderValue('subBranches', params.subBranches);
    updateSliderValue('longueur', params.longueur);
    updateSliderValue('angle', params.angle, (v) => Math.round(v) + '°');
    updateSliderValue('teinte', params.teinte);
    updateSliderValue('saturation', params.saturation);
    updateSliderValue('rotation', params.rotation, (v) => Math.round(v * 3.6) + '°');
    if (paramValues.speed) paramValues.speed.textContent = speedMultiplier.toFixed(1) + 'x';
}

/**
 * Gestion du redimensionnement (canvas fixe)
 */
function windowResized() {
    // Le canvas garde une taille fixe pour ce projet
}

