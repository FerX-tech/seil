// Palabras de 5 letras, sin tildes. Cambiar la lista cambia el orden de los retos futuros:
// conviene hacerlo solo entre versiones.
export const PALABRAS = `
abeja abril acero actor agrio aguja aldea aleta altar amigo ancla andar anexo angel anime anual apoyo
arbol arena arroz asado atlas autor avena avion ayuda bahia baile balsa banco barba barco barro
batir bebida bello besar bicho bingo blusa bolsa bomba borde botin bravo brazo breve brisa broma bruja
brujo bucle bueno burro cable cabra cacao caida calle calma calor campo canal canto carne carta
casco cebra cenar cerca cerdo cesta chico chile cielo cinco circo cisne citar clase clave clavo
clima cobra cobre cocer coche codigo coral corte costa crema crudo cueva curso danza dedal delta
denso diana dieta disco doble dolor donde drama ducha dulce duque ebano enano enero error espia
etapa exito extra falda falso fango farol fauna feliz feria fibra ficha fideo final firma flaco
flora fluir fondo forma freno fresa fruta fuego fuera gafas ganso garza gente giro globo golpe
gordo gorra grado grano grasa grifo gripe gritar grupo guion gusto hacha hielo hiena higo hijos
hogar hoja horno hotel hueso huevo humor ideal idolo igual india islas jabon jamon jarra jaula
joven joyas juego jugar jugos junio justo karma koala labio lagarto lapiz largo larva latir leche
lento letra libro licor limon linea lista llama llave lluvia lobos lucha lugar lunar lunes madre
magia mango manta marca marea marzo mayor medio melon menta metal metro miedo mitad molde monje
monte moral mosca motor mueble mundo museo musgo nadar nieto nieve nivel noche norte novia nube
nuera nueve oasis ocaso oeste oliva opera orden oreja oruga ostra oveja padre pagar palma panal
panda papel pared parra pasta patio pausa pecho pedal peine perla perro pesca piano piedra pinza
pista pizza placa plano plata playa plaza plomo pluma pobre poema polen pollo polvo pozos prado
prisa pulga pulpo punto queso quince radio rampa raton razon redes regla reina reloj remar renta
resto reyes riego ritmo robot rocas rodar rollo ronda rosca rubio rueda ruido rumbo sabor salsa
salto salud santo selva senda serio siete siglo silla sirena sobre solar sonar sopa suave subir
sucio suelo sueño surco tabla talla tarde tarta techo tecla temor tenis tigre tinta tocar tomar
torre torta total traje trapo trece tren trigo trono trozo truco trueno tumba tunel turno unico
union vacio valle vapor varon vecino velas verde viaje video viejo viento vigor villa vino virus
visor vista volar yegua yogur zorro zumo niñez cañon piñon señal señor leñar bañar paños niños
araña caña dueño baños
`.trim().split(/\s+/).filter((w) => w.length === 5);
