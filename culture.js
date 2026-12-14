// All four versions share the same answer order. Source notes: CULTURE.md.
(() => {
  const monuments = 'https://www.villafranca.es/conoce-villafranca/monumentos/';
  const tourism = 'https://www.vivevillafranca.es/';
  const fiestas = 'https://www.tudelahoy.com/event/cultura-ocio/villafranca-programa-fiestas-santa-eufemia-2026/20260902090044064752.html';

  window.VF_STOPS = [
    {
      id: 'santa', name: 'Iglesia de Santa Eufemia', icon: 'church', source: monuments, correct: 1,
      es: {
        clue: 'Busca la torre que cambia de forma al subir.',
        story: '¡Arriba la vista! La torre de Santa Eufemia es un puzle de ladrillo barroco. Los tres primeros cuerpos son cuadrados. En el último, cada esquina se convierte en una cara más. Pista: los arquitectos lo llaman octógono.',
        question: '¿Cuántos lados tiene el último cuerpo de la torre?',
        answers: ['Seis', 'Ocho', 'Diez'],
        fact: 'La torre se inspira en la de la catedral de Tudela. Debajo aún se conserva una capilla gótica.'
      },
      en: {
        clue: 'Find the tower that changes shape as it rises.',
        story: 'Look up! The tower of Santa Eufemia is a Baroque brick puzzle. Its first three tiers are square. At the top, each corner becomes an extra face. Hint: architects call this shape an octagon.',
        question: 'How many sides does the top tier have?',
        answers: ['Six', 'Eight', 'Ten'],
        fact: 'Tudela Cathedral inspired this tower. A Gothic chapel still survives beneath it.'
      },
      fr: {
        clue: 'Trouve la tour qui change de forme en prenant de la hauteur.',
        story: 'Lève les yeux ! La tour de Santa Eufemia est un casse-tête baroque en brique. Les trois premiers étages sont carrés. Au dernier, chaque coin devient une face de plus. Indice : les architectes appellent cette forme un octogone.',
        question: 'Combien de côtés compte le dernier étage de la tour ?',
        answers: ['Six', 'Huit', 'Dix'],
        fact: 'La tour s’inspire de celle de la cathédrale de Tudela. Juste en dessous subsiste une chapelle gothique.'
      },
      de: {
        clue: 'Such den Turm, der nach oben hin seine Form ändert.',
        story: 'Schau hoch! Der barocke Backsteinturm von Santa Eufemia ist ein Geometrierätsel. Seine ersten drei Geschosse sind quadratisch. Ganz oben wird aus jeder Ecke eine zusätzliche Seite. Tipp: Diese Form heißt Oktogon.',
        question: 'Wie viele Seiten hat das oberste Geschoss?',
        answers: ['Sechs', 'Acht', 'Zehn'],
        fact: 'Vorbild war der Turm der Kathedrale von Tudela. Unter dem Turm ist noch eine gotische Kapelle erhalten.'
      }
    },
    {
      id: 'atrio', name: 'El Atrio', icon: 'music', source: fiestas, correct: 2,
      es: {
        clue: 'Asómate al mirador del paseo Marqués de Vadillo.',
        story: 'Imagina el 16 de septiembre al amanecer. La villa aún bosteza cuando los Auroros de Villafranca anuncian cantando el día de Santa Eufemia. Después llegan las dianas de la Banda Municipal La Villafranquesa. ¡Dos despertadores y ni una pila!',
        question: '¿Quién canta la primera alarma del día de la patrona?',
        answers: ['La Villafranquesa', 'La Escuela de Jotas', 'Los Auroros'],
        fact: 'El Atrio domina la vega del Aragón. Entre choperas y arenas, el río Arga desemboca en el Aragón cerca de aquí.'
      },
      en: {
        clue: 'Find the lookout on Paseo Marqués de Vadillo.',
        story: 'Picture dawn on 16 September. The town is still yawning when the Auroros de Villafranca sing to announce the feast of Santa Eufemia. Later, the town band La Villafranquesa plays its morning marches. Two alarm clocks, no batteries!',
        question: 'Who sings the first wake-up call on the patron saint’s day?',
        answers: ['La Villafranquesa', 'Escuela de Jotas', 'The Auroros'],
        fact: 'El Atrio overlooks the Aragón valley. Nearby, the River Arga flows into the Aragón among poplars and sandbanks.'
      },
      fr: {
        clue: 'Rejoins le belvédère du Paseo Marqués de Vadillo.',
        story: 'Imagine le 16 septembre à l’aube. Le village bâille encore quand les Auroros de Villafranca annoncent en chantant la fête de Santa Eufemia. Puis la fanfare municipale La Villafranquesa joue ses marches matinales. Deux réveils, zéro pile !',
        question: 'Qui chante le premier réveil le jour de la sainte patronne ?',
        answers: ['La Villafranquesa', 'L’Escuela de Jotas', 'Les Auroros'],
        fact: 'L’Atrio domine la vallée de l’Aragón. Non loin, l’Arga se jette dans l’Aragón entre peupliers et bancs de sable.'
      },
      de: {
        clue: 'Such den Aussichtspunkt am Paseo Marqués de Vadillo.',
        story: 'Stell dir den frühen Morgen des 16. September vor. Noch gähnt der Ort, da kündigen die Auroros de Villafranca mit ihrem Gesang das Fest der Santa Eufemia an. Später spielt die Stadtkapelle La Villafranquesa ihre Weckmärsche. Zwei Wecker, keine Batterien!',
        question: 'Wer singt am Fest der Schutzpatronin den ersten Weckruf?',
        answers: ['La Villafranquesa', 'Die Escuela de Jotas', 'Die Auroros'],
        fact: 'Vom Atrio blickt man ins Tal des Aragón. Ganz in der Nähe mündet der Arga zwischen Pappeln und Sandbänken in den Aragón.'
      }
    },
    {
      id: 'bobadilla', name: 'Palacio de los Bobadilla', icon: 'palace',
      source: tourism + 'ruta-barroca/palacio-de-los-bobadilla', correct: 2,
      es: {
        clue: 'Da con el palacio de los arquillos bajo el tejado.',
        story: 'Te toca restaurar la fachada. La puerta principal lleva piedra y los balcones, hierro. ¿Y el resto? Hace unos tres siglos, aquí levantaron un palacio entero a base de bloques de arcilla cocida, la firma del barroco de la Ribera.',
        question: '¿Qué pides para reparar el muro?',
        answers: ['Mármol', 'Granito', 'Ladrillo'],
        fact: 'Tres ménsulas sostienen el balcón principal. En el ático, los arquillos repiten los dibujos geométricos de Santa Eufemia.'
      },
      en: {
        clue: 'Find the palace with a row of little arches under the roof.',
        story: 'The façade needs your restoration skills. Stone frames the main door and ironwork lines the balconies. For the walls, builders used blocks of fired clay about three centuries ago. That warm colour is a hallmark of Baroque buildings in the Ribera.',
        question: 'Which material should you order for the wall?',
        answers: ['Marble', 'Granite', 'Brick'],
        fact: 'Three brackets support the main balcony. The little arches in the attic echo the geometric patterns at Santa Eufemia.'
      },
      fr: {
        clue: 'Repère le palais aux petites arcades sous le toit.',
        story: 'À toi de restaurer la façade ! La porte est en pierre et les balcons sont ornés de ferronneries. Pour les murs, il y a environ trois siècles, on a choisi des blocs de terre cuite, signature du baroque de la Ribera.',
        question: 'Quel matériau commandes-tu pour réparer le mur ?',
        answers: ['Du marbre', 'Du granit', 'De la brique'],
        fact: 'Trois consoles soutiennent le balcon principal. Les arcades du dernier étage reprennent les motifs géométriques de Santa Eufemia.'
      },
      de: {
        clue: 'Finde den Palast mit den kleinen Bögen unterm Dach.',
        story: 'Du sollst die Fassade restaurieren. Stein rahmt den Eingang, kunstvolle Eisengitter zieren die Balkone. Für die Mauern nahmen die Baumeister vor rund drei Jahrhunderten Blöcke aus gebranntem Ton. Typisch für den Barock der Ribera!',
        question: 'Was bestellst du für die Mauer?',
        answers: ['Marmor', 'Granit', 'Backsteine'],
        fact: 'Drei Konsolen tragen den Hauptbalkon. Die kleinen Bögen im Dachgeschoss greifen die geometrischen Muster von Santa Eufemia auf.'
      }
    },
    {
      id: 'carmen', name: 'Convento del Carmen', icon: 'church', source: monuments, correct: 0,
      es: {
        clue: 'Acércate al convento de los carmelitas, junto al Atrio.',
        story: 'La iglesia del convento es del siglo XVIII. Su fachada juega al despiste: la espadaña tiene dos arcos para las campanas y el pórtico de entrada, uno más. Si llueve durante las Jornadas Barrocas, ya sabes dónde resguardarte.',
        question: '¿Bajo cuántos arcos puedes entrar en el pórtico?',
        answers: ['Tres', 'Dos', 'Cinco'],
        fact: 'En 2025, las Jornadas Barrocas cerraron aquí con un concierto de Apollo’s Cabinet. Dentro hay retablos rococó.'
      },
      en: {
        clue: 'Head to the Carmelite convent beside El Atrio.',
        story: 'This 18th-century church has a puzzle for you. The bell gable has two arches for bells. The entrance porch has one more. Now you know where to take shelter if it rains during the town’s Baroque festival.',
        question: 'How many arches lead into the porch?',
        answers: ['Three', 'Two', 'Five'],
        fact: 'Apollo’s Cabinet played the closing concert of the 2025 Baroque festival here, in a church full of Rococo altarpieces.'
      },
      fr: {
        clue: 'Rejoins le couvent des Carmes, près de l’Atrio.',
        story: 'Cette église du XVIIIᵉ siècle te lance un défi. Le clocher-mur a deux arcades pour les cloches. Le porche d’entrée en a une de plus. Un bon abri en cas d’averse pendant les Journées baroques !',
        question: 'Combien d’arcades donnent accès au porche ?',
        answers: ['Trois', 'Deux', 'Cinq'],
        fact: 'En 2025, l’ensemble Apollo’s Cabinet a clôturé les Journées baroques dans cette église aux retables rococo.'
      },
      de: {
        clue: 'Lauf zum Karmeliterkloster am Atrio.',
        story: 'Die Klosterkirche aus dem 18. Jahrhundert stellt dir eine Aufgabe. Die Glockenwand hat zwei Bögen für die Glocken, die Vorhalle hat einen mehr. Falls es während der Barocktage regnet, findest du dort Schutz.',
        question: 'Wie viele Bögen führen in die Vorhalle?',
        answers: ['Drei', 'Zwei', 'Fünf'],
        fact: 'Zum Abschluss der Barocktage 2025 spielte Apollo’s Cabinet hier zwischen kunstvollen Rokokoaltären.'
      }
    },
    {
      id: 'fueros', name: 'Plaza de los Fueros', icon: 'music',
      source: 'https://www.navarra.es/NR/rdonlyres/144FE1A6-E8AD-42F5-91AC-A31B6B5D0969/205011/programa2011.pdf#page=106', correct: 0,
      es: {
        clue: 'Busca la plaza donde homenajearon a todo un coro.',
        story: 'En 2026 esta plaza aplaudió los 50 años del Coro y Rondalla de Villafranca. Imagina el ensayo: a un lado, el coro de voces mixtas; al otro, la rondalla con bandurrias, laúdes, guitarras y acordeones. ¡Te han prestado una bandurria!',
        question: '¿A qué sección te sumas con tu instrumento?',
        answers: ['A la rondalla', 'Al coro', 'A los gaiteros'],
        fact: 'El grupo nació en 1976 por iniciativa vecinal. Sus canciones han viajado hasta Suiza e Italia.'
      },
      en: {
        clue: 'Find the square where the town honoured an entire choir.',
        story: 'In 2026 this square celebrated 50 years of the Coro y Rondalla de Villafranca. Picture rehearsal: a mixed choir on one side, the rondalla with lutes, guitars, accordions and small plucked instruments called bandurrias on the other. Someone hands you a bandurria!',
        question: 'Which section should you join with your instrument?',
        answers: ['The rondalla', 'The choir', 'The pipers'],
        fact: 'Local people founded the group in 1976. Its songs have travelled as far as Switzerland and Italy.'
      },
      fr: {
        clue: 'Trouve la place où le village a fêté une chorale entière.',
        story: 'En 2026, cette place a fêté les 50 ans du Coro y Rondalla de Villafranca. Imagine la répétition : d’un côté, le chœur mixte ; de l’autre, la rondalla avec luths, guitares, accordéons et bandurrias, de petits instruments à cordes pincées. On te prête une bandurria !',
        question: 'Avec qui vas-tu jouer ?',
        answers: ['La rondalla', 'Le chœur', 'Les joueurs de gaïta'],
        fact: 'Des habitants ont fondé le groupe en 1976. Ses chansons ont voyagé jusqu’en Suisse et en Italie.'
      },
      de: {
        clue: 'Finde den Platz, auf dem ein ganzer Chor geehrt wurde.',
        story: '2026 feierte der Coro y Rondalla de Villafranca hier sein 50-jähriges Bestehen. Stell dir die Probe vor: links der gemischte Chor, rechts die Rondalla mit Lauten, Gitarren, Akkordeons und kleinen Zupfinstrumenten namens Bandurrias. Jemand reicht dir eine Bandurria!',
        question: 'Wo spielst du mit?',
        answers: ['Bei der Rondalla', 'Im Chor', 'Bei den Gaitaspielern'],
        fact: '1976 gründeten Leute aus dem Ort die Gruppe. Ihre Lieder haben es bis in die Schweiz und nach Italien geschafft.'
      }
    },
    {
      id: 'castillo', name: 'Mirador del Castillo', icon: 'leaf', source: tourism + 'historia', correct: 0,
      es: {
        clue: 'Sube al mirador de la fortaleza desaparecida.',
        story: 'Imagina que encuentras una carta medieval en este cerro, donde hubo una fortaleza. Va dirigida a los vecinos de Alesves. ¡No te has equivocado de pueblo! Con los privilegios de Sancho VI el Sabio, la villa se hizo «franca» y cambió de nombre.',
        question: '¿Qué nombre antiguo pondrías en el mapa de Villafranca?',
        answers: ['Alesves', 'Rodezno', 'Arga'],
        fact: 'Su pasado es aún más antiguo. En 1970, unas excavaciones en las afueras sacaron a la luz tres grandes mosaicos romanos.'
      },
      en: {
        clue: 'Climb to the lookout where a fortress once stood.',
        story: 'Imagine finding a medieval letter on this old fortress hill. It’s addressed to the people of Alesves. Right town, different name! King Sancho VI granted special privileges, including tax breaks. The settlement became a “free town”, a villa franca.',
        question: 'Which older name belongs on a map of Villafranca?',
        answers: ['Alesves', 'Rodezno', 'Arga'],
        fact: 'Its history goes back even further. Excavations outside town in 1970 uncovered three large Roman mosaics.'
      },
      fr: {
        clue: 'Monte au belvédère de l’ancienne forteresse.',
        story: 'Imagine une lettre médiévale retrouvée sur cette colline jadis fortifiée. Elle s’adresse aux habitants d’Alesves. Tu es au bon endroit ! Les privilèges fiscaux de Sanche VI le Sage en ont fait une « ville franche », d’où le nom de Villafranca.',
        question: 'Quel ancien nom inscrirais-tu sur la carte de Villafranca ?',
        answers: ['Alesves', 'Rodezno', 'Arga'],
        fact: 'Son histoire remonte bien plus loin. En 1970, des fouilles aux abords du village ont révélé trois grandes mosaïques romaines.'
      },
      de: {
        clue: 'Steig zum Aussichtspunkt der verschwundenen Festung hinauf.',
        story: 'Stell dir vor, du findest auf diesem ehemaligen Burghügel einen mittelalterlichen Brief an die Bewohner von Alesves. Du bist hier richtig! König Sancho VI. gewährte dem Ort Steuervergünstigungen. So wurde er zur „freien Stadt“, zur Villa franca.',
        question: 'Welcher frühere Name gehört auf die Karte von Villafranca?',
        answers: ['Alesves', 'Rodezno', 'Arga'],
        fact: 'Die Geschichte reicht noch weiter zurück. Bei Ausgrabungen am Ortsrand kamen 1970 drei große römische Mosaike ans Licht.'
      }
    },
    {
      id: 'plaza', name: 'Plaza de España', icon: 'star', source: fiestas, correct: 1,
      es: {
        clue: 'Ve al balcón del Ayuntamiento, donde estallan las fiestas.',
        story: '¡Abran paso a los gigantes! En las fiestas de Santa Eufemia, La Villafranquesa acompaña a los vecinos desde el Atrio hasta esta plaza. Aquí toman el relevo los gaiteros y los gigantes de la comparsa se ponen a bailar.',
        question: '¿Qué grupo marca el paso de camino a la plaza?',
        answers: ['Los Auroros', 'La Villafranquesa', 'El Coro y Rondalla'],
        fact: 'En septiembre, el cohete desde el balcón anuncia las fiestas. En las Jornadas Barrocas, la plaza se convierte en mercado.'
      },
      en: {
        clue: 'Head to the town hall balcony where the festivities begin.',
        story: 'Make way for the giants! During the Santa Eufemia festivities, La Villafranquesa leads the townspeople from El Atrio to this square. Here the gaiteros take over on their pipes, and the towering parade figures start to dance.',
        question: 'Who sets the pace on the way to the square?',
        answers: ['The Auroros', 'La Villafranquesa', 'Coro y Rondalla'],
        fact: 'A rocket from the balcony opens the September festivities. The square hosts a market during the Baroque festival.'
      },
      fr: {
        clue: 'Rejoins le balcon de la mairie, point de départ des fêtes.',
        story: 'Place aux géants ! Pendant les fêtes de Santa Eufemia, La Villafranquesa accompagne les habitants de l’Atrio jusqu’à cette place. Les gaiteros prennent alors le relais et les immenses géants du cortège se mettent à danser.',
        question: 'Qui donne le rythme en chemin vers la place ?',
        answers: ['Les Auroros', 'La Villafranquesa', 'Le Coro y Rondalla'],
        fact: 'En septembre, une fusée tirée du balcon ouvre les fêtes. Pendant les Journées baroques, un marché s’installe sur la place.'
      },
      de: {
        clue: 'Lauf zum Rathausbalkon, wo das Fest beginnt.',
        story: 'Platz für die Riesen! Beim Fest der Santa Eufemia begleitet La Villafranquesa die Leute vom Atrio bis auf diesen Platz. Hier übernehmen die Gaitaspieler, und die riesigen Figuren des Festumzugs fangen an zu tanzen.',
        question: 'Wer gibt auf dem Weg zum Platz den Takt vor?',
        answers: ['Die Auroros', 'La Villafranquesa', 'Der Coro y Rondalla'],
        fact: 'Eine Feuerwerksrakete vom Balkon eröffnet im September das Fest. Während der Barocktage wird der Platz zum Markt.'
      }
    },
    {
      id: 'portal', name: 'Virgen del Portal', icon: 'church',
      source: tourism + 'ruta-barroca/basilica-de-la-virgen-del-portal/', correct: 2,
      es: {
        clue: 'Sigue el rastro de una antigua entrada a la villa.',
        story: 'Antes de que se levantara esta iglesia de ladrillo en el siglo XVII, una imagen de la Virgen recibía a los viajeros en una de las puertas medievales de Villafranca. La puerta dejó una pista en el nombre del templo.',
        question: '¿Qué significa «Portal» en este caso?',
        answers: ['Un patio de palacio', 'Un arco del claustro', 'Una entrada a la villa'],
        fact: 'La torre barroca es de un solo cuerpo octogonal. En el interior, filigranas de yeso cubren las bóvedas.'
      },
      en: {
        clue: 'Trace an old entrance to the town.',
        story: 'Long before this brick church went up in the 17th century, an image of the Virgin welcomed travellers at one of Villafranca’s medieval gates. The Spanish name of the church still holds a clue to that greeting.',
        question: 'What does “Portal” mean here?',
        answers: ['A palace courtyard', 'A cloister arch', 'A town gate'],
        fact: 'The Baroque tower has a single octagonal tier. Inside, ornate plasterwork covers the vaults.'
      },
      fr: {
        clue: 'Retrouve la trace d’une ancienne entrée du village.',
        story: 'Bien avant la construction de cette église de brique au XVIIᵉ siècle, une image de la Vierge accueillait les voyageurs à l’une des portes médiévales de Villafranca. Le nom du sanctuaire en garde le souvenir.',
        question: 'Que signifie « Portal » ici ?',
        answers: ['Une cour de palais', 'Une arcade du cloître', 'Une porte de la ville'],
        fact: 'La tour baroque possède un seul étage octogonal. À l’intérieur, de fines décorations en plâtre ornent les voûtes.'
      },
      de: {
        clue: 'Spüre einen früheren Zugang zum Ort auf.',
        story: 'Lange vor dem Bau dieser Backsteinkirche im 17. Jahrhundert begrüßte ein Marienbild die Reisenden an einem mittelalterlichen Stadttor von Villafranca. Der Name der Kirche erinnert noch heute daran.',
        question: 'Was bedeutet „Portal“ in diesem Namen?',
        answers: ['Ein Palasthof', 'Ein Kreuzgangbogen', 'Ein Stadttor'],
        fact: 'Der Barockturm besteht aus einem einzigen achteckigen Geschoss. Im Inneren schmücken feine Stuckarbeiten die Gewölbe.'
      }
    },
    {
      id: 'cava', name: 'Casa de Cultura', icon: 'music',
      source: 'https://www.diariodenavarra.es/noticias/navarra/tudela_ribera/2014/06/29/fin_curso_escuela_jotas_villafranca_165338_1007.html', correct: 1,
      es: {
        clue: 'Busca el número 33 de la calle Cava.',
        story: 'En 2014, tras años sin escuela, volvió la Escuela de Jotas de Villafranca. Doce alumnos cantaron en esta Casa de Cultura para cerrar el curso. Hoy te toca salir a escena. Respira hondo y piensa en el género que también toca La Villafranquesa.',
        question: '¿Qué vas a cantar para seguir la tradición de esa escuela?',
        answers: ['Una aurora', 'Una jota navarra', 'Un villancico'],
        fact: 'En esta misma dirección figura la Escuela de Música Fernando Calahorra. ¡En la calle Cava cuesta quedarse sin repertorio!'
      },
      en: {
        clue: 'Find number 33 on Calle Cava.',
        story: 'In 2014 Villafranca revived its Escuela de Jotas, a school for traditional jota singing. Twelve students sang here at the cultural centre to close the school year. Your turn on stage! Even La Villafranquesa plays this local style.',
        question: 'What will you sing to carry on the school’s tradition?',
        answers: ['An aurora dawn song', 'A Navarrese jota', 'A Christmas carol'],
        fact: 'The Fernando Calahorra music school shares this address. You’ll never run out of tunes on Calle Cava!'
      },
      fr: {
        clue: 'Cherche le numéro 33 de la rue Cava.',
        story: 'En 2014, Villafranca a relancé son Escuela de Jotas, où l’on apprend à chanter la jota. Douze élèves ont chanté ici, à la maison de la culture, pour clore l’année scolaire. À toi de monter sur scène ! Même La Villafranquesa joue cette musique.',
        question: 'Que vas-tu chanter pour perpétuer la tradition de cette école ?',
        answers: ['Une aurora, chant de l’aube', 'Une jota navarraise', 'Un chant de Noël'],
        fact: 'L’école de musique Fernando Calahorra se trouve à la même adresse. Rue Cava, on ne manque pas de mélodies !'
      },
      de: {
        clue: 'Such die Hausnummer 33 in der Calle Cava.',
        story: '2014 eröffnete in Villafranca wieder eine Escuela de Jotas, eine Schule für den traditionellen Jota-Gesang. Zwölf Schüler sangen zum Schuljahresende hier im Kulturhaus. Jetzt gehörst du auf die Bühne! Auch La Villafranquesa spielt diese Musik.',
        question: 'Was singst du in der Tradition dieser Schule?',
        answers: ['Eine Aurora, ein Morgenlied', 'Eine Jota aus Navarra', 'Ein Weihnachtslied'],
        fact: 'Auch die Musikschule Fernando Calahorra hat hier ihre Adresse. In der Calle Cava gehen die Melodien nie aus!'
      }
    },
    {
      id: 'tren', name: 'Estación de Villafranca de Navarra', icon: 'train',
      source: tourism + 'eventos', correct: 1,
      es: {
        clue: 'Corre hasta la estación. ¡Te espera una merienda de viaje!',
        story: 'En la estación te dan una bolsa para el viaje. Dentro hay una culeca, el bollo dulce de la romería de San Pedro Culequero. No muerdas todavía: en el centro se esconde algo cocido, con clara y yema.',
        question: '¿Qué guarda la culeca?',
        answers: ['Una manzana asada', 'Un huevo duro', 'Crema de almendras'],
        fact: '¿Prefieres las natillas? En otra romería, San Pedro Natillero, los vecinos las llevan a la misma ermita.'
      },
      en: {
        clue: 'Run to the station for a snack to take on your travels.',
        story: 'Imagine someone at the station hands you a bag for the journey. Inside is a culeca, a sweet bun from the San Pedro Culequero pilgrimage. Hold that first bite! Something boiled, with a white and a yolk, is tucked inside.',
        question: 'What’s hiding in the culeca?',
        answers: ['A baked apple', 'A hard-boiled egg', 'Almond cream'],
        fact: 'Prefer custard? For another pilgrimage, San Pedro Natillero, locals bring their natillas to the very same chapel.'
      },
      fr: {
        clue: 'File à la gare chercher ton goûter pour le voyage.',
        story: 'Imagine qu’à la gare on te tende un sac pour le trajet. Dedans, une culeca, la brioche du pèlerinage de San Pedro Culequero. Attends avant de croquer ! Au centre se cache quelque chose de cuit, avec un blanc et un jaune.',
        question: 'Que cache la culeca ?',
        answers: ['Une pomme au four', 'Un œuf dur', 'De la crème d’amandes'],
        fact: 'Tu préfères la crème aux œufs ? Les habitants apportent leurs natillas à la même chapelle pour le pèlerinage de San Pedro Natillero.'
      },
      de: {
        clue: 'Lauf zum Bahnhof und hol dir deinen Reiseproviant.',
        story: 'Stell dir vor, am Bahnhof reicht dir jemand eine Tüte für die Reise. Darin liegt eine culeca, ein süßes Brötchen von der Wallfahrt San Pedro Culequero. Noch nicht reinbeißen! In der Mitte steckt etwas Gekochtes mit Eiweiß und Dotter.',
        question: 'Was steckt in der culeca?',
        answers: ['Ein Bratapfel', 'Ein hart gekochtes Ei', 'Mandelcreme'],
        fact: 'Lieber Vanillecreme? Zur Wallfahrt San Pedro Natillero bringen die Leute ihre Natillas zur selben Kapelle mit.'
      }
    }
  ];
})();
