// Ordered to match the tour. Stable names keep a recording attached to its lesson.
export const narrationLines = [
  {
    "id": "intro",
    "en": "What happens when you hit Send in ChatGPT? Your prompt could race through a cable under the ocean to a data center. How can the answer be back on your phone in just twenty seconds?",
    "es": "¿Qué pasa cuando tocas Enviar en ChatGPT? Tu mensaje podría viajar por un cable bajo el océano hasta un centro de datos. ¿Cómo puede llegar la respuesta a tu teléfono en solo veinte segundos?"
  },
  {
    "id": "send",
    "en": "Finish this sentence. The capital of France is... You probably know the answer. Tap the blue arrow. Let’s see how a machine does it.",
    "es": "Completa esta frase. La capital de Francia es... Seguro que ya lo sabes. Toca la flecha azul y veamos cómo lo hace una máquina."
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
    "en": "What if the computers were overseas? Follow the red cable from the beach, down into the water. Let’s peek inside. Under that armor, lasers send your message through strands of glass. We’re showing invisible infrared light in green.",
    "es": "¿Y si las computadoras estuvieran al otro lado del mar? Sigue el cable rojo desde la playa hasta el fondo. Miremos dentro. Bajo esa armadura, un láser envía tu mensaje por fibras de vidrio. El verde representa la luz infrarroja, que no podemos ver."
  },
  {
    "id": "seafloor",
    "en": "See the envelope racing past the fish? The cable stays put on the ocean floor. It's the light inside that moves. The red lines on the globe show how cables link continents.",
    "es": "Mira el sobre entre los peces. El cable no se mueve del fondo del mar. ¡Lo que viaja es la luz! Las líneas rojas del mapa muestran cómo los cables unen continentes."
  },
  {
    "id": "data-center",
    "en": "This cable brings your question up from the ocean floor. On shore, it runs to a data center. The computers inside work together on your answer.",
    "es": "Este cable lleva tu pregunta desde el fondo del mar hasta la costa. En tierra, llega a un centro de datos. Allí, muchas computadoras trabajan juntas para responderte."
  },
  {
    "id": "security",
    "en": "This gate is really software. The service unlocks your message and checks your request. You’re in!",
    "es": "Esta puerta representa un programa. El servicio descifra el mensaje y revisa tu solicitud. ¡Adelante!"
  },
  {
    "id": "gpu",
    "en": "The chip does lots of little calculations at once. With clues like “capital” and “France,” the AI predicts the next word. Paris!",
    "es": "Un chip hace muchos cálculos a la vez. Con pistas como capital y Francia, la inteligencia artificial predice qué sigue. En este caso, París."
  },
  {
    "id": "tokens",
    "en": "The AI splits your message into pieces. Here, each word gets a number. For “capital,” it’s nine zero two nine. Each piece is called a token. Sometimes it’s just part of a word.",
    "es": "La inteligencia artificial divide tu mensaje en partes. Aquí, cada palabra tiene un número. Para «capital», es nueve, cero, dos, nueve. Cada parte se llama token. A veces es solo un pedacito de una palabra."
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
