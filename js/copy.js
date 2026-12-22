/* All on-screen text, in English and Spanish. */
// These two prompts contain single-byte UTF-8 characters, including spaces.
// Keep the keyboard, the message bubble and the byte tiles on the same string.
function prompt(first, second) {
  const text = first + " " + second;
  const bytes = new TextEncoder().encode(text);
  return {prompt:text, promptLines:[first,second], bytes};
}
// These two replies happen to be one token per word or punctuation mark
// in o200k_base. Keep word spacing on the phone, punctuation tiles in the model.
function reply(parts) {
  return {replyTokens: parts, answer: parts.join("").trim().split(" ")};
}
const en = prompt("The capital of","France is");
const es = prompt("La capital de","Francia es");

// Token IDs use the o200k_base vocabulary. After the first token each includes
// the preceding space. The display omits that space inside the individual tiles.
export const appCopy={
  en:{
    htmlLang:"en",documentTitle:"Journey of a Prompt",brand:"Journey of a prompt",timerLabel:"Time in this example",
    kicker:(i,n,name)=>`Stop ${i} of ${n} · ${name}`,
    cellularTitle:"If you use mobile data",cellularSay:"The phone sends by radio to a <b>cell tower</b> on your carrier’s network.",
    next:"Next stop →",nextStep:"Next",back:"Go back one step",
    introTitle:"You hit Send in ChatGPT. Then what?",
    introSay:{
      phone:"In this example, your prompt gets a reply in <b>20 seconds</b>.",
      ocean:"Your prompt can cross an ocean through a <b>fiber-optic cable</b>.",
      center:"Computers in a <b>data center</b> write the reply.",
      reply:"How does it all fit into <b>20 seconds</b>?"
    },
    introName:"Intro",jump:"Jump to a stop",start:"Start trip",
    cont:"Continue",stepOf:(i,n)=>`Step ${i} of ${n}`,ready:l=>`Take your time. Tap “${l}” when you are ready.`,slow:"Slow",fast:"Fast",auto:"Auto",autoOn:"Auto-play is on: it moves on by itself. Tap to pause.",autoOff:"Auto-play: let it move on by itself",
    replay:"Replay trip",restart:"Start over",
    ...en,
    keyboard:{locale:"EN",middle:"asdfghjkl",underline:"France",suggestions:["“is”","isn’t","issued"]},
    ...reply([" Paris",","," the"," City"," of"," Light","."]),
    labels:{model:"6.2 Astra",effort:"High",ask:"Ask anything",message:"Message",wifi:"Wi-Fi router",tower:"Cell tower · mobile data",provider:"Internet provider",router:"router",fiber:"glass fiber cable",sea:"Ocean floor|13,000 feet deep",speed:"450 million mph",you:"Your phone|Florida",far:"The AI's data center",dcs:"Data center|New York",to:"To",
      dc:"DATA CENTER",dnsTitle:"The internet's address book",guard:"Security check",checking:"Checking…",ok:"✓ Allowed",director:"Traffic director",busy:"busy",free:"free",gpu:"GPU",fiberSize:"0.125 mm",signal:"Infrared light"},
    capitalExamples:["A capital city", "Money for a bakery"],
    cutaway:{shore:"What if the computers were overseas?",follow:"Follow the <b>red cable</b> from the beach into the sea.",inside:"Let’s look inside the <b>same cable</b>.",armor:"Steel armor",protect:"Protects the fibers",diameter:"Diameter of a bare glass fiber",falseColor:"Invisible to us, shown in green"},
    stops:[
      {name:"Your phone",title:"Can you finish this sentence?",say:"Tap the <b>blue arrow</b> to ask ChatGPT.",action:"Send",
       beats:[["Words become numbers",["Here, each character uses <b>8 bits</b>.","Find the <b>F</b> in France. Its bits are <b>01000110</b>.",[String(en.bytes.length*8),"bits in this text, including the spaces"]]],
              ["Locked with a key",["The phone <b>encrypts</b> your message.","Only the right <b>key</b> can unscramble it.","Sealed. <b>Follow the envelope.</b>"]]]},
      {name:"Through the air",title:"The first hop is Wi-Fi",say:"On Wi-Fi, your phone talks to the <b>router</b>. On mobile data, it talks to a <b>cell tower</b>.",action:"Follow Wi-Fi",
       beats:[["From home to the internet",["Wi-Fi carries your question across the room to the <b>router</b>.","This home has <b>fiber</b>. Light carries the question down the line.","Your <b>internet provider</b> forwards the question toward the AI."]]]},
      {name:"The internet",title:"The long trip",say:"From your phone in <b>Florida</b> to a data center in <b>New York</b>.",action:"Start the trip",
       beats:[["How do words travel through glass?",["The laser sends a pattern of <b>light</b>.","In one second, light travels about <b>124,000 miles</b> through fiber."]],
              ["Under the ocean",["Follow the <b>envelope</b> along the red cable.","The cable stays put. The <b>light</b> travels through it.","Undersea cables carry most <b>international data</b>."]]]},
      {name:"Data center",title:"The data center",say:"A giant building of computers that <b>never sleep</b>.",action:"Go inside",
       beats:[["The front door",["Is the service allowed to <b>accept this request</b>?","The service <b>decrypts</b> the message and checks the request."]],
              ["What does the chip do?",["Meet the <b>GPU</b>.","A GPU does many small calculations at once.","The model predicts the <b>next token</b>. Here it’s a whole word."]]]},
      {name:"Inside the AI"},
      {name:"Trip home",title:"The trip home",say:"In this example, the reply arrives <b>all at once</b>.",action:"Open answer",
       beats:[["Your phone unlocks the reply",["Here, the whole answer appears <b>at once</b>.","Other replies can appear <b>bit by bit</b>."]]]}
    ],
    finale:["Where did the time go?",[["20 seconds","from Send to reply in this example. The time can vary."],"The AI spent most of that time <b>building the reply</b>.","Your next reply could be <b>faster or slower</b>."]],
    subs:[
      {name:"Words to numbers",title:"How does AI read words?",say:"First, it splits your message into pieces.",
       numbers:"Here, each word gets its own <b>ID number</b>.",
       token:"Each piece is called a <b>token</b>. It can be a word or part of one."},
      {name:"Meaning",title:"One word, two meanings",say:"These sample numbers stand for learned patterns. Does <b>capital</b> mean a city or money?"},
      {name:"Links",title:"Attention uses context",say:"In “capital of <b>France</b>,” which meaning fits? Tap a word to explore its clues."},
      {name:"Chances",title:"Why Paris?",say:"During <b>training</b>, the model practiced predicting the next token.",
       context:"With this prompt, the patterns it learned make <b>Paris</b> more likely than Lyon."},
      {name:"Model layers",title:"What happens after Paris?",say:"Here we pick the top prediction. A model can also pick a less likely token.",
       layers:"The model processes <b>Paris</b> using clues from earlier tokens.",
       math:"One prediction can take <b>millions of multiplications</b> and additions."},
      {name:"Repeat",title:"One token at a time",say:"What comes after <b>Paris</b>?",
       comma:"Even the <b>comma</b> goes through the model’s layers.",
       reuse:"The model reuses earlier work and repeats the math for <b>each new token</b>.",
       complete:"Even the final <b>period</b> took a prediction."}
    ],
    exampleOdds:"Example probabilities",layerLabels:["New token","Model layers","Prediction"],
    mathExample:"Example calculation",replySoFar:"Reply so far",
    chipLesson:{prompt:"Your message",lane:"Many calculations at once",next:"A likely next word",pieces:"Each word and its number",pair:t=>t.word+", number "+t.id},
    fpInfo:t=>`<b>${t.word}</b>: ${t.meaning}`,
    attention:(w,l)=>`<b>${w}</b> ${l}`,
    choices:[{word:"Paris",percent:92,color:"#ffb545"},{word:"Lyon",percent:3,color:"#55a7ff"},{word:"Marseille",percent:2,color:"#b685ff"},{word:"Berlin",percent:1,color:"#28d7bd"},{word:"Others",percent:2,color:"#ff6f91"}],
    tokens:[
      {word:"The",id:976,color:"#76d5c2",kind:"pointer word",meaning:"It says a specific thing is coming."},
      {word:"capital",id:9029,color:"#f6bd60",kind:"idea word",meaning:"A capital can be a city or the money used to start a business."},
      {word:"of",id:328,color:"#7fb3ff",kind:"connector",meaning:"It says the capital belongs to something."},
      {word:"France",id:10128,color:"#8fd17f",kind:"place name",meaning:"It points to a country in Europe and facts about it."},
      {word:"is",id:382,color:"#bda7f2",kind:"helper verb",meaning:"It signals that the next word completes a fact."}
    ],
    relations:[
      {label:"is the first word. Only its own information is available here.",lines:[{from:0,w:6}]},
      {label:"can use “The,” but the phrase so far could still be about a city or money.",lines:[{from:0,w:6}]},
      {label:"links back to “capital.” Capital of what? The next word gives a clue.",lines:[{from:1,w:9},{from:0,w:3}]},
      {label:"is the clue. In “capital of France,” a capital is a city.",lines:[{from:1,w:11},{from:2,w:5}]},
      {label:"can draw on “capital” and “France” to predict a city such as Paris.",lines:[{from:3,w:12},{from:1,w:9},{from:2,w:5},{from:0,w:4}]}
    ]
  },
  es:{
    htmlLang:"es",documentTitle:"El viaje de un prompt",brand:"El viaje de un prompt",timerLabel:"Tiempo en este ejemplo",
    kicker:(i,n,name)=>`Parada ${i} de ${n} · ${name}`,
    cellularTitle:"Si usas datos móviles",cellularSay:"El teléfono envía la señal a una <b>antena celular</b> de tu operador.",
    next:"Siguiente parada →",nextStep:"Sigue",back:"Volver un paso",
    introTitle:"Tocas Enviar en ChatGPT. ¿Y ahora qué?",
    introSay:{
      phone:"En este ejemplo, recibes la respuesta en <b>20 segundos</b>.",
      ocean:"Tu mensaje puede cruzar el océano por un <b>cable de fibra óptica</b>.",
      center:"Las computadoras de un <b>centro de datos</b> escriben la respuesta.",
      reply:"¿Cómo pasa todo eso en <b>20 segundos</b>?"
    },
    introName:"Introducción",jump:"Ir a una parada",start:"Iniciar viaje",
    cont:"Continuar",stepOf:(i,n)=>`Paso ${i} de ${n}`,ready:l=>`Sin prisa. Toca “${l}” cuando quieras seguir.`,slow:"Lento",fast:"Rápido",auto:"Auto",autoOn:"Modo automático activo: avanza solo. Toca para pausar.",autoOff:"Modo automático: que avance solo",
    replay:"Repetir viaje",restart:"Volver al inicio",
    ...es,
    keyboard:{locale:"ES",middle:"asdfghjklñ",underline:"Francia",suggestions:["“es”","está","eso"]},
    ...reply([" París",","," la"," Ciudad"," de"," la"," Luz","."]),
    labels:{model:"6.2 Astra",effort:"Alto",ask:"Pregunta lo que quieras",message:"Mensaje",wifi:"Router Wi-Fi",tower:"Antena celular · datos móviles",provider:"Proveedor de internet",router:"router",fiber:"cable de fibra de vidrio",sea:"Fondo del océano|13,000 pies de profundidad",speed:"450 millones de mph",you:"Tu teléfono|Florida",far:"Centro de datos de la IA",dcs:"Centro de datos|Nueva York",to:"Para",
      dc:"CENTRO DE DATOS",dnsTitle:"El directorio de internet",guard:"Control de seguridad",checking:"Revisando…",ok:"✓ Autorizado",director:"Director de tráfico",busy:"ocupado",free:"libre",gpu:"GPU",fiberSize:"0,125 mm",signal:"Luz infrarroja"},
    capitalExamples:["La capital de un país", "El capital de una panadería"],
    cutaway:{shore:"¿Y si la IA estuviera al otro lado del mar?",follow:"Sigue el <b>cable rojo</b> desde la playa hasta el fondo.",inside:"Veamos el <b>mismo cable</b> por dentro.",armor:"Armadura de acero",protect:"Protege las fibras",diameter:"Diámetro de una fibra de vidrio",falseColor:"Invisible para nosotros, aquí en verde"},
    stops:[
      {name:"Tu teléfono",title:"¿Puedes completar la frase?",say:"Toca la <b>flecha azul</b> para preguntarle a ChatGPT.",action:"Enviar",
       beats:[["Las palabras se vuelven números",["Aquí cada carácter ocupa <b>8 bits</b>.","Busca la <b>F</b> de Francia. Sus bits son <b>01000110</b>.",[String(es.bytes.length*8),"bits en este texto, incluidos los espacios"]]],
              ["Cerrado con llave",["El teléfono <b>cifra</b> el mensaje con una clave.","Sin la clave, los datos son ilegibles.","Sellado. <b>Sigue el sobre.</b>"]]]},
      {name:"Por el aire",title:"El primer salto es por wifi",say:"Con wifi, el teléfono se comunica con el <b>router</b>. Con datos móviles, usa una <b>antena celular</b>.",action:"Seguir el wifi",
       beats:[["De casa a internet",["Tu pregunta cruza el cuarto por wifi hasta el <b>router</b>.","Esta casa tiene <b>fibra óptica</b>. La pregunta viaja por el cable en forma de luz.","Tu <b>proveedor de internet</b> la encamina hacia la inteligencia artificial."]]]},
      {name:"Internet",title:"El viaje largo",say:"De tu teléfono en <b>Florida</b> a un centro de datos en <b>Nueva York</b>.",action:"Empezar el viaje",
       beats:[["¿Cómo viajan las palabras por el vidrio?",["El láser envía un patrón de <b>luz</b>.","En un segundo, la luz recorre unos <b>200 000 km</b> por la fibra."]],
              ["Bajo el océano",["Sigue el <b>sobre</b> por el cable rojo.","El cable no se mueve. La <b>luz</b> viaja por dentro.","Los cables submarinos transportan la mayoría de los <b>datos internacionales</b>."]]]},
      {name:"Centro de datos",title:"El centro de datos",say:"Un edificio gigante de computadoras que <b>nunca duermen</b>.",action:"Entrar",
       beats:[["La puerta de entrada",["¿Está <b>autorizada</b> la solicitud?","El servicio <b>descifra</b> el mensaje y revisa la solicitud."]],
              ["¿Qué hace el chip?",["Este chip es la <b>GPU</b>.","Una GPU hace muchos cálculos a la vez.","El modelo predice el <b>siguiente token</b>. Aquí es una palabra entera."]]]},
      {name:"Dentro de la IA"},
      {name:"Viaje de regreso",title:"El viaje de vuelta",say:"En este ejemplo, la respuesta llega <b>de una vez</b>.",action:"Abrir respuesta",
       beats:[["Tu teléfono abre la respuesta",["Aquí aparece <b>toda de una vez</b>.","Otras respuestas pueden aparecer <b>poco a poco</b>."]]]}
    ],
    finale:["¿En qué se fue el tiempo?",[["20 segundos","del envío a la respuesta en este ejemplo. El tiempo puede variar."],"La IA dedicó casi todo ese tiempo a <b>preparar la respuesta</b>.","La próxima respuesta podría tardar <b>más o menos</b>."]],
    subs:[
      {name:"De palabras a números",title:"¿Cómo lee la IA?",say:"Primero divide tu mensaje en partes.",
       numbers:"Aquí, cada palabra tiene su propio <b>número</b>.",
       token:"Cada parte se llama <b>token</b>. Puede ser una palabra o parte de ella."},
      {name:"Significado",title:"Una palabra, dos sentidos",say:"Estos números ilustran los patrones aprendidos. ¿<b>Capital</b> significa ciudad o dinero?"},
      {name:"Conexiones",title:"La atención usa el contexto",say:"En «la capital de <b>Francia</b>», ¿qué significa «capital»? Toca una palabra para ver las pistas."},
      {name:"Probabilidades",title:"¿Por qué París?",say:"Durante el <b>entrenamiento</b>, el modelo aprendió a predecir el siguiente token.",
       context:"Con esta frase, los patrones que aprendió hacen que <b>París</b> sea más probable que Lyon."},
      {name:"Capas del modelo",title:"¿Qué pasa después de París?",say:"Aquí elegimos el token más probable. El modelo también puede elegir otro.",
       layers:"El modelo procesa <b>París</b> con las pistas de los tokens anteriores.",
       math:"Una predicción puede requerir <b>millones de multiplicaciones</b> y sumas."},
      {name:"Repetir",title:"Un token a la vez",say:"¿Qué sigue después de <b>París</b>?",
       comma:"Hasta la <b>coma</b> pasa por las capas del modelo.",
       reuse:"El modelo aprovecha el trabajo anterior y repite los cálculos con <b>cada token nuevo</b>.",
       complete:"Incluso el <b>punto final</b> necesitó una predicción."}
    ],
    exampleOdds:"Probabilidades de ejemplo",layerLabels:["Nuevo token","Capas del modelo","Predicción"],
    mathExample:"Ejemplo de cálculo",replySoFar:"Respuesta hasta ahora",
    chipLesson:{prompt:"Tu mensaje",lane:"Muchos cálculos a la vez",next:"Una palabra probable",pieces:"Cada palabra y su número",pair:t=>t.word+", número "+t.id},
    fpInfo:t=>`<b>${t.word}</b>: ${t.meaning}`,
    attention:(w,l)=>`<b>${w}</b> ${l}`,
    choices:[{word:"París",percent:92,color:"#ffb545"},{word:"Lyon",percent:3,color:"#55a7ff"},{word:"Madrid",percent:2,color:"#b685ff"},{word:"Roma",percent:1,color:"#28d7bd"},{word:"Otros",percent:2,color:"#ff6f91"}],
    tokens:[
      {word:"La",id:4579,color:"#76d5c2",kind:"palabra que señala",meaning:"Avisa que viene una cosa específica."},
      {word:"capital",id:9029,color:"#f6bd60",kind:"palabra de idea",meaning:"La capital es una ciudad. El capital puede ser el dinero para abrir un negocio."},
      {word:"de",id:334,color:"#7fb3ff",kind:"conector",meaning:"Dice que la capital pertenece a algo."},
      {word:"Francia",id:72774,color:"#8fd17f",kind:"nombre de lugar",meaning:"Apunta a un país de Europa y a datos sobre él."},
      {word:"es",id:878,color:"#bda7f2",kind:"verbo de ayuda",meaning:"Avisa que la siguiente palabra completa un dato."}
    ],
    relations:[
      {label:"es la primera palabra. Aquí solo cuenta su propia información.",lines:[{from:0,w:6}]},
      {label:"toma una pista de «La». Decimos «la capital» para una ciudad y «el capital» para el dinero.",lines:[{from:0,w:6}]},
      {label:"se conecta con «capital». ¿La capital de dónde? La siguiente palabra da una pista.",lines:[{from:1,w:9},{from:0,w:3}]},
      {label:"da otra pista. En «la capital de Francia» buscamos una ciudad.",lines:[{from:1,w:11},{from:2,w:5}]},
      {label:"puede usar «capital» y «Francia» para predecir una ciudad como París.",lines:[{from:3,w:12},{from:1,w:9},{from:2,w:5},{from:0,w:4}]}
    ]
  }
};
