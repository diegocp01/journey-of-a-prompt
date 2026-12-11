// Ordered to match the tour. Stable names keep a recording attached to its lesson.
export const narrationLines = [
  {
    "id": "intro",
    "en": "Where does a question go after you tap Send? Follow the little envelope. We’re going all the way to the AI and back.",
    "es": "¿Adónde va tu pregunta cuando tocas Enviar? Sigue ese sobrecito. Vamos a visitar a la inteligencia artificial y a volver contigo."
  },
  {
    "id": "send",
    "en": "See the unfinished sentence on the phone? Tap the blue arrow. Let’s see how the AI fills in the blank.",
    "es": "¿Ves la frase a medias en el teléfono? Toca la flecha azul. Vamos a ver cómo la completa la inteligencia artificial."
  },
  {
    "id": "binary",
    "en": "Look at those ones and zeros. Even the letter F in France has its own pattern. That’s how a phone stores text.",
    "es": "Mira esos unos y ceros. Hasta la efe de Francia tiene su propia combinación. Así guarda las letras tu teléfono."
  },
  {
    "id": "lock",
    "en": "Click! That lock means the phone scrambled your message. Anyone watching it pass would need the right key to read it.",
    "es": "¡Clic! Ese candado indica que el teléfono cifró tu mensaje. Si alguien lo ve pasar, necesita la clave correcta para leerlo."
  },
  {
    "id": "wireless",
    "en": "See the Wi-Fi icon? This phone sends your question to the router on the desk. If you turn Wi-Fi off and use mobile data, your phone talks to a cell tower instead.",
    "es": "¿Ves el símbolo de wifi? Este teléfono envía tu pregunta al router del escritorio. Si apagas el wifi y usas datos móviles, el teléfono se comunica con una antena de telefonía móvil."
  },
  {
    "id": "radio",
    "en": "Watch the question hop to the router by radio. From there, it travels through this home’s fiber line to your internet provider. The provider sends it on toward the AI.",
    "es": "Mira cómo la pregunta llega al router por ondas de radio. De ahí viaja por la fibra óptica de esta casa hasta tu proveedor de internet. El proveedor la encamina hacia la inteligencia artificial."
  },
  {
    "id": "route",
    "en": "Let’s follow that envelope out of the neighborhood. Pull back a little farther, and you can see both ends of the trip. One dot is your phone in Florida. The other is a data center in New York.",
    "es": "Sigamos el sobre mientras sale del barrio. Si nos alejamos un poco más, vemos el viaje completo. Un punto es tu teléfono en Florida. El otro es un centro de datos en Nueva York."
  },
  {
    "id": "fiber",
    "en": "Watch the cable open up. Those thin threads inside are glass. Flashes of light carry your question through them.",
    "es": "Mira cómo se abre el cable. Esos hilos tan finos son de vidrio. Por ellos viaja tu pregunta en forma de destellos de luz."
  },
  {
    "id": "seafloor",
    "en": "What if the computers were across the ocean? Follow the envelope past the fish. Light carries your message inside that cable. The red lines on the globe show how cables link continents.",
    "es": "¿Y si las computadoras estuvieran al otro lado del océano? Sigue el sobre entre los peces. La luz lleva tu mensaje por el cable. Las líneas rojas del mapa muestran cómo los cables conectan continentes."
  },
  {
    "id": "data-center",
    "en": "This cable brings your question up from the ocean floor. On shore, it runs to a data center. The computers inside work together on your answer.",
    "es": "Este cable lleva tu pregunta desde el fondo del mar hasta la costa. En tierra, llega a un centro de datos. Allí, muchas computadoras trabajan juntas para responderte."
  },
  {
    "id": "security",
    "en": "At the front door, the service checks that your request is allowed through. Now it can open your message and get to work.",
    "es": "En la entrada, el servicio comprueba que tu solicitud tenga permiso para pasar. Ya puede abrir el mensaje y empezar a trabajar."
  },
  {
    "id": "gpu",
    "en": "The chip does lots of little calculations at once. With clues like “capital” and “France,” the AI predicts the next word. Paris!",
    "es": "El chip hace muchos cálculos a la vez. Con pistas como «capital» y «Francia», la inteligencia artificial predice la palabra que sigue. ¡París!"
  },
  {
    "id": "tokens",
    "en": "A barcode tells the checkout scanner which cereal you picked. A token ID does something similar for a piece of text. Tap a piece to see its number.",
    "es": "Piensa en una caja de cereal. Al escanear su código de barras, la caja registradora sabe qué producto elegiste. Cada trocito de texto también tiene un número. Se llama ID de token. Toca un trocito para verlo."
  },
  {
    "id": "meaning",
    "en": "See the numbers under capital? That’s its starting pattern. Paris is a capital city. The money to open a bakery is capital, too. Which meaning fits here?",
    "es": "Mira los números bajo la palabra capital. Son su punto de partida. París es la capital de un país. El dinero para abrir una panadería también se llama capital."
  },
  {
    "id": "attention",
    "en": "Follow the line from capital to France. Attention lets the model combine clues from earlier words. The phrase “capital of France” points to a city. Paris would fit next.",
    "es": "Sigue la línea de capital a Francia. La atención permite combinar pistas de palabras anteriores. En la frase “la capital de Francia”, buscamos una ciudad. París encaja."
  },
  {
    "id": "scores",
    "en": "Which city fits next? Look at the bars. Here, Paris gets a higher score than Lyon because it fits the sentence better.",
    "es": "¿Qué ciudad encaja mejor? Mira las barras. Aquí París tiene más puntos que Lyon porque encaja mejor en la frase."
  },
  {
    "id": "predict",
    "en": "Paris goes at the end. Now Paris is part of the sentence, so it helps the model pick what comes next.",
    "es": "París va al final. Ahora París es parte de la frase y ayuda al modelo a elegir lo que sigue."
  },
  {
    "id": "loop",
    "en": "Watch the answer grow. Each new piece helps the model predict the next one. Paris, the City of Light!",
    "es": "Mira cómo crece la respuesta. Cada trocito ayuda al modelo a predecir el siguiente. ¡París, la Ciudad de la Luz!"
  },
  {
    "id": "home",
    "en": "Here comes the reply! It races back through the cable, all the way home. Your router sends it to the phone over Wi-Fi. In this example, the whole reply arrives together.",
    "es": "¡Ya vuelve la respuesta! Viaja por el cable hasta tu casa. El router la envía a tu teléfono por wifi. En este ejemplo, llega toda de una vez."
  },
  {
    "id": "answer",
    "en": "Your phone unlocks the reply and turns the numbers back into letters. There it is on the screen: Paris, the City of Light.",
    "es": "Tu teléfono descifra la respuesta y convierte los números en letras otra vez. Ya puedes leerla. París, la Ciudad de la Luz."
  },
  {
    "id": "recap",
    "en": "Watch the trip again! Our example took twenty seconds. The AI spent most of that time building the reply. Your next reply might be faster or slower.",
    "es": "¡Mira el viaje otra vez! Este ejemplo duró veinte segundos. La IA pasó casi todo ese tiempo preparando la respuesta. La próxima puede tardar más o menos."
  }
];
