// Contenu de la roue des émotions, repris de Rose des émotions
/* eslint-disable */
export const FAMILIES = [
  { id:"joie", name:"Joie", positive:true,
    message:"Quelque chose d'important pour toi est nourri. La joie donne de l'élan et l'envie de partager.",
    needs:["Célébration","Partage","Jeu","Accomplissement","Appartenance"],
    tips:["Savoure : décris-toi le moment en détail pendant 30 secondes.","Note ce qui a rendu ce moment possible, pour pouvoir le retrouver.","Partage-le avec quelqu'un qui compte pour toi.","Remercie quelqu'un, ou remercie-toi."],
    secs:[
      {name:"Contentement", desc:"Sentiment calme que les choses sont bien comme elles sont.", ters:["Satisfaction","Plénitude","Ravissement"]},
      {name:"Enthousiasme", desc:"Élan joyeux tourné vers ce qui vient.", ters:["Excitation","Élan","Impatience joyeuse"]},
      {name:"Fierté", desc:"Joie liée à ce que l'on a fait ou à ce que l'on est.", ters:["Confiance en soi","Accomplissement","Dignité"]},
      {name:"Amusement", desc:"Joie légère, liée au jeu et à l'humour.", ters:["Gaieté","Espièglerie","Légèreté"]}
    ]},
  { id:"amour", name:"Amour", positive:true,
    message:"Le lien avec quelqu'un est nourri : affection, appartenance, intimité.",
    needs:["Affection","Appartenance","Intimité","Reconnaissance","Partage"],
    tips:["Dis à la personne ce qu'elle t'apporte.","Écris trois choses pour lesquelles tu ressens de la gratitude.","Offre un geste d'attention : un message, un appel, un contact.","Prends un moment de qualité ensemble, sans écran."],
    secs:[
      {name:"Tendresse", desc:"Douceur et affection envers quelqu'un.", ters:["Affection","Attendrissement","Chaleur"]},
      {name:"Gratitude", desc:"Reconnaissance pour ce que l'on reçoit.", ters:["Reconnaissance","Appréciation","Bienveillance"]},
      {name:"Connexion", desc:"Sentiment d'être proche et compris.", ters:["Proximité","Appartenance","Intimité"]},
      {name:"Désir", desc:"Attirance et envie de se rapprocher.", ters:["Attirance","Passion","Envie"]}
    ]},
  { id:"degout", name:"Dégoût",
    message:"Quelque chose heurte ton intégrité ou tes valeurs. Le dégoût t'aide à mettre de la distance avec ce qui ne te convient pas.",
    needs:["Intégrité","Respect","Cohérence","Espace","Authenticité"],
    tips:["Prends de la distance, physique ou mentale, avec ce qui te dérange.","Nomme la valeur qui a été heurtée.","Si c'est tourné contre toi (honte) : parle-toi comme à quelqu'un que tu aimes.","Pose une limite claire : « Ceci ne me convient pas. »"],
    secs:[
      {name:"Aversion", desc:"Rejet de ce qui semble répugnant ou toxique.", ters:["Écœurement","Répulsion","Révulsion"]},
      {name:"Mépris", desc:"Sentiment de supériorité ou de rejet envers quelqu'un.", ters:["Dédain","Condescendance","Jugement"]},
      {name:"Gêne", desc:"Inconfort face au regard des autres.", ters:["Malaise","Embarras","Pudeur"]},
      {name:"Honte", desc:"Sentiment de ne pas être à la hauteur, tourné contre soi.", ters:["Humiliation","Culpabilité","Dévalorisation"]}
    ]},
  { id:"peur", name:"Peur",
    message:"Ton corps te signale un danger possible. La peur demande de la sécurité, de l'information ou du soutien.",
    needs:["Sécurité","Prévisibilité","Soutien","Clarté","Calme"],
    tips:["Respire lentement : inspire 4 secondes, expire 6 secondes, pendant 2 minutes.","Ancre-toi avec le 5-4-3-2-1 : 5 choses vues, 4 touchées, 3 entendues, 2 senties, 1 goûtée.","Sépare ce qui dépend de toi de ce qui n'en dépend pas.","Demande du soutien, ou l'information qui te manque.","Fais un tout petit premier pas plutôt que tout le chemin."],
    secs:[
      {name:"Anxiété", desc:"Inquiétude tournée vers ce qui pourrait arriver.", ters:["Inquiétude","Nervosité","Appréhension"]},
      {name:"Stress", desc:"Sentiment d'avoir trop à gérer en même temps.", ters:["Pression","Tension","Débordement"]},
      {name:"Insécurité", desc:"Sentiment de fragilité face aux autres ou à la situation.", ters:["Vulnérabilité","Fragilité","Intimidation"]},
      {name:"Effroi", desc:"Peur intense et soudaine.", ters:["Panique","Terreur","Alarme"]}
    ]},
  { id:"colere", name:"Colère",
    message:"Une limite a été franchie ou une injustice est perçue. La colère donne l'énergie de protéger ce qui compte.",
    needs:["Respect","Justice","Considération","Limites respectées","Équité"],
    tips:["Fais une pause avant de répondre : sors, bois un verre d'eau, compte jusqu'à 10.","Décharge l'énergie : marche rapide, sport, secoue les bras.","Exprime-toi en « je » : ce que j'observe, ce que je ressens, ce dont j'ai besoin, ce que je demande.","Pose une limite claire et calme.","Écris tout ce que tu ressens sans filtre, puis jette la feuille."],
    secs:[
      {name:"Frustration", desc:"Contrariété quand un but est bloqué.", ters:["Agacement","Irritation","Contrariété"]},
      {name:"Rage", desc:"Colère intense, difficile à contenir.", ters:["Fureur","Exaspération","Emportement"]},
      {name:"Ressentiment", desc:"Colère qui dure après une blessure.", ters:["Amertume","Rancune","Jalousie"]},
      {name:"Indignation", desc:"Colère face à ce qui semble injuste.", ters:["Révolte","Offense","Sentiment d'injustice"]}
    ]},
  { id:"tristesse", name:"Tristesse",
    message:"Tu fais face à une perte, un manque ou une déception. La tristesse invite à ralentir et à chercher du réconfort.",
    needs:["Réconfort","Soutien","Repos","Écoute","Appartenance"],
    tips:["Autorise-toi à ressentir, sans te juger : pleurer soulage.","Appelle ou écris à quelqu'un de confiance.","Offre-toi un geste doux : boisson chaude, couverture, musique.","Écris ce que tu as perdu ou ce qui te manque.","Sors marcher quelques minutes à la lumière du jour."],
    secs:[
      {name:"Chagrin", desc:"Peine liée à une perte ou une blessure.", ters:["Peine","Blessure","Deuil"]},
      {name:"Solitude", desc:"Sentiment d'être à l'écart, sans lien.", ters:["Isolement","Abandon","Exclusion"]},
      {name:"Découragement", desc:"Perte d'élan et d'espoir.", ters:["Abattement","Impuissance","Désespoir"]},
      {name:"Déception", desc:"Écart entre ce que l'on espérait et ce qui est.", ters:["Désillusion","Regret","Nostalgie"]},
      {name:"Lassitude", desc:"Manque d'énergie ou d'intérêt.", ters:["Fatigue","Épuisement","Ennui","Vide"]}
    ]},
  { id:"surprise", name:"Surprise",
    message:"Quelque chose d'inattendu vient d'arriver. La surprise mobilise ton attention pour comprendre.",
    needs:["Compréhension","Clarté","Stabilité","Apprentissage","Prévisibilité"],
    tips:["Prends quelques secondes avant de réagir.","Pose des questions pour comprendre ce qui se passe.","Observe vers quoi la surprise évolue : elle se transforme souvent en une autre émotion.","Note ce que tu as appris de nouveau."],
    secs:[
      {name:"Étonnement", desc:"Réaction face à l'inattendu.", ters:["Stupéfaction","Ébahissement","Curiosité"]},
      {name:"Émerveillement", desc:"Surprise mêlée d'admiration.", ters:["Fascination","Admiration","Éblouissement"]},
      {name:"Confusion", desc:"Difficulté à comprendre ce qui se passe.", ters:["Perplexité","Désorientation","Doute"]},
      {name:"Choc", desc:"Surprise forte qui déstabilise.", ters:["Sidération","Bouleversement","Déstabilisation"]}
    ]},
  { id:"serenite", name:"Sérénité", positive:true,
    message:"Tu es en sécurité et en accord avec le moment. C'est un bon moment pour te ressourcer.",
    needs:["Calme","Sécurité","Harmonie","Repos","Présence"],
    tips:["Remarque ce qui t'aide à te sentir ainsi, pour le retrouver plus tard.","Prends trois respirations lentes pour ancrer le moment.","Profites-en pour une activité qui te nourrit."],
    secs:[
      {name:"Calme", desc:"Absence de tension, rythme apaisé.", ters:["Détente","Apaisement","Quiétude"]},
      {name:"Sécurité", desc:"Sentiment d'être à l'abri et stable.", ters:["Confiance","Stabilité","Ancrage"]},
      {name:"Espoir", desc:"Confiance dans ce qui vient.", ters:["Optimisme","Encouragement","Ouverture"]},
      {name:"Présence", desc:"Être pleinement ici et maintenant.", ters:["Recueillement","Centrage","Lâcher-prise"]}
    ]}
];
export const FAM = Object.fromEntries(FAMILIES.map(f => [f.id, f]));
export const HEX = {joie:[237,161,0],amour:[232,123,164],degout:[0,131,0],peur:[98,80,214],colere:[227,73,72],tristesse:[42,120,214],surprise:[235,104,52],serenite:[27,175,122]};

export const NEEDS = [
  ["Corps", ["Repos","Sommeil","Nourriture","Mouvement","Santé","Contact physique"]],
  ["Sécurité", ["Sécurité","Stabilité","Prévisibilité","Protection","Calme"]],
  ["Lien", ["Appartenance","Écoute","Soutien","Affection","Intimité","Partage","Réconfort"]],
  ["Reconnaissance", ["Considération","Respect","Reconnaissance","Valorisation"]],
  ["Autonomie", ["Liberté","Choix","Espace","Indépendance","Limites respectées"]],
  ["Sens", ["Contribution","Accomplissement","Cohérence","Apprentissage","Clarté","Compréhension","Authenticité","Intégrité"]],
  ["Ressourcement", ["Jeu","Détente","Beauté","Créativité","Nature","Célébration","Harmonie","Présence"]],
  ["Justice", ["Équité","Honnêteté","Confiance","Justice"]]
];
export const BODY = ["Gorge serrée","Boule au ventre","Nœud à l'estomac","Cœur qui s'accélère","Poitrine oppressée","Souffle court","Mâchoire serrée","Épaules tendues","Mal de tête","Chaleur au visage","Mains moites","Tremblements","Frissons","Larmes aux yeux","Corps lourd","Fatigue","Agitation","Nausée","Chaleur dans la poitrine","Légèreté","Détente","Énergie","Sourire"];
export const PLACES = ["Maison","Travail","Études","Transports","Dehors","Chez des proches","Commerces","Lieu de soin","En ligne"];
export const PEOPLE = ["En solo","Partenaire","Enfants","Famille","Amis","Collègues","Inconnus","Animal"];
export const ACTIVITIES = ["Réveil","Travail","Études","Repas","Trajet","Tâches","Sport","Écrans","Conversation","Loisir","Repos","Soins","Coucher"];
export const MOODS = ["Très difficile","Difficile","Neutre","Bien","Très bien"];
export const ENERGY = ["Très basse","Basse","Moyenne","Bonne","Très haute"];
export const INTENS = ["Légère","Modérée","Nette","Forte","Très forte"];
export const FAM_COLOR: Record<string,string> = {joie:"#eda100",amour:"#e87ba4",degout:"#008300",peur:"#6250d6",colere:"#e34948",tristesse:"#2a78d6",surprise:"#eb6834",serenite:"#1baf7a"};
