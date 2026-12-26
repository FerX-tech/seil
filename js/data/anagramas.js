// Palabra: pista. La pista evita dudas cuando las letras sirven para varias palabras.
export const ANAGRAMAS = `
faro: Guía a los barcos de noche
marea: Sube y baja en la playa
brújula: Siempre señala el norte
marinero: Trabaja a bordo
tortuga: Lleva la casa a cuestas
pirata: Busca tesoros ajenos
delfín: Mamífero marino muy listo
puente: Une dos orillas
molino: Gira con el viento
castillo: Tiene torres y almenas
jirafa: Come de los árboles más altos
canguro: Salta y lleva a su cría en la bolsa
pingüino: Ave que nada y no vuela
elefante: Tiene trompa
cocodrilo: Reptil de grandes mandíbulas
ardilla: Guarda nueces
caracol: Va despacio y deja rastro
murciélago: Duerme boca abajo
camello: Cruza el desierto
conejo: Salta y tiene orejas largas
naranja: Fruta y color
cereza: Fruta pequeña que va de dos en dos
sandía: Fruta de verano, verde por fuera
plátano: Fruta que se pela con la mano
aceituna: Sale del olivo
tomate: Rojo y base del gazpacho
patata: Ingrediente de la tortilla
cebolla: Te hace llorar
galleta: Se moja en la leche
helado: Se derrite en verano
croqueta: Se reboza y se fríe
chocolate: Sale del cacao
mermelada: Se unta en la tostada
ventana: Deja pasar la luz
escalera: Tiene peldaños
espejo: Te devuelve la mirada
lámpara: Ilumina la habitación
almohada: Apoyas en ella la cabeza
cortina: Tapa la ventana
nevera: Conserva la comida fría
cuchara: Para tomar la sopa
botella: Se cierra con un tapón
paraguas: Se abre cuando llueve
bufanda: Abriga el cuello
sombrero: Cubre la cabeza
zapato: Va en el pie
guante: Tiene cinco dedos y no es una mano
maleta: Se llena antes de viajar
mochila: Bolsa que va a la espalda
billete: Lo necesitas para subir al tren
camino: Se hace al andar
montaña: Se escala hasta la cima
desierto: Arena y poca agua
volcán: Expulsa lava
bosque: Lleno de árboles
cascada: Agua que cae desde lo alto
estrella: Brilla de noche
planeta: Gira alrededor de una estrella
cometa: Vuela atada a un hilo
satélite: La Luna es uno
invierno: Estación más fría
primavera: Estación de las flores
tormenta: Trae rayos y truenos
arcoíris: Siete colores en el cielo
relámpago: Luz antes del trueno
guitarra: Tiene seis cuerdas
trompeta: Instrumento de viento metal
tambor: Se toca con baquetas
violín: Se toca con arco
orquesta: Muchos músicos y un director
canción: Letra con música
teatro: Tiene escenario y telón
película: Se ve en el cine
novela: Historia larga por escrito
pintura: Arte de los cuadros
escultura: Arte de dar forma a la piedra
biblioteca: Presta libros
cuaderno: Se llena de apuntes
diccionario: Va de la A a la Z
profesor: Enseña en clase
médico: Cura a los enfermos
bombero: Apaga incendios
panadero: Trabaja de madrugada con harina
cartero: Reparte la correspondencia
astronauta: Viaja al espacio
bicicleta: Dos ruedas y pedales
autobús: Tiene paradas por la ciudad
avión: Despega y aterriza
semáforo: Rojo, ámbar y verde
carretera: Por ella van los coches
teléfono: Suena cuando te llaman
teclado: Está lleno de letras
pantalla: Donde se ven las imágenes
martillo: Golpea clavos
tornillo: Se aprieta girando
tijeras: Cortan papel
aguja: Lleva hilo
botón: Cierra la camisa
moneda: Tiene cara y cruz
tesoro: Suele estar enterrado
corona: La lleva un rey
espada: Arma de los caballeros
dragón: Echa fuego por la boca
fantasma: Lleva una sábana blanca
gigante: Muy, muy grande
sirena: Mitad mujer, mitad pez
corazón: Late sin parar
rodilla: Articulación de la pierna
pestaña: Pelo que protege el ojo
sonrisa: Gesto de alegría
abrazo: Se da con los dos brazos
secreto: No se cuenta a nadie
sorpresa: No te la esperas
verdad: Lo contrario de la mentira
silencio: Desaparece si lo nombras
`.trim().split('\n').map((line) => {
  const [word, clue] = line.split(': ');
  return { word, clue };
});
