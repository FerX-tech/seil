// Refranes para Mensaje cifrado.
export const REFRANES = `
A quien madruga Dios le ayuda
Más vale tarde que nunca
No por mucho madrugar amanece más temprano
Perro ladrador poco mordedor
En boca cerrada no entran moscas
Más vale pájaro en mano que ciento volando
Ojos que no ven corazón que no siente
Camarón que se duerme se lo lleva la corriente
A caballo regalado no le mires el diente
Dime con quién andas y te diré quién eres
Quien mucho abarca poco aprieta
No hay mal que por bien no venga
Cría cuervos y te sacarán los ojos
De tal palo tal astilla
El que ríe el último ríe mejor
A mal tiempo buena cara
Agua que no has de beber déjala correr
Aunque la mona se vista de seda mona se queda
Barriga llena corazón contento
Cuando el río suena agua lleva
Donde hay patrón no manda marinero
El que la sigue la consigue
En casa del herrero cuchillo de palo
Gato escaldado del agua fría huye
Haz bien y no mires a quién
La avaricia rompe el saco
Las apariencias engañan
Lo barato sale caro
Mal de muchos consuelo de tontos
Más sabe el diablo por viejo que por diablo
No dejes para mañana lo que puedas hacer hoy
No es oro todo lo que reluce
No se ganó Zamora en una hora
Nunca digas de esta agua no beberé
Obras son amores y no buenas razones
Piensa el ladrón que todos son de su condición
Quien a buen árbol se arrima buena sombra le cobija
Quien calla otorga
Quien no arriesga no gana
Quien siembra vientos recoge tempestades
Sarna con gusto no pica
Todos los caminos llevan a Roma
Tanto va el cántaro a la fuente que al final se rompe
Una golondrina no hace verano
Vísteme despacio que tengo prisa
Zapatero a tus zapatos
Ande yo caliente y ríase la gente
A palabras necias oídos sordos
Cada oveja con su pareja
Después de la tormenta viene la calma
El hábito no hace al monje
El ojo del amo engorda al caballo
Hombre prevenido vale por dos
La unión hace la fuerza
Las paredes oyen
Más vale prevenir que curar
Mucho ruido y pocas nueces
Poco a poco se llega lejos
Quien tiene un amigo tiene un tesoro
Sobre gustos no hay nada escrito
`.trim().split('\n');

// Año: hecho, para Cronología. Los años negativos son antes de Cristo.
export const HECHOS = `
-2560: Se levanta la Gran Pirámide de Guiza
-776: Primeros Juegos Olímpicos de la Antigüedad
-753: Fundación legendaria de Roma
-323: Muere Alejandro Magno
-44: Asesinan a Julio César
79: El Vesubio sepulta Pompeya
476: Cae el Imperio romano de Occidente
711: Llegan los musulmanes a la península ibérica
800: Coronan emperador a Carlomagno
1066: Batalla de Hastings
1095: Se convoca la primera cruzada
1215: Se firma la Carta Magna inglesa
1347: La peste negra llega a Europa
1453: Los otomanos toman Constantinopla
1492: Colón llega a América
1512: Miguel Ángel termina la bóveda de la Capilla Sixtina
1522: Elcano completa la primera vuelta al mundo
1571: Batalla de Lepanto
1588: Fracasa la Armada Invencible
1605: Se publica la primera parte del Quijote
1610: Galileo descubre lunas de Júpiter
1656: Velázquez pinta «Las meninas»
1666: Gran incendio de Londres
1687: Newton publica sus leyes del movimiento
1755: Terremoto de Lisboa
1776: Estados Unidos declara su independencia
1789: Empieza la Revolución francesa
1796: Jenner prueba la vacuna de la viruela
1805: Batalla de Trafalgar
1815: Napoleón pierde en Waterloo
1819: Abre el Museo del Prado
1824: Se estrena la Novena de Beethoven
1837: Victoria sube al trono británico
1848: Primer ferrocarril de la península, de Barcelona a Mataró
1859: Darwin publica «El origen de las especies»
1869: Se inaugura el canal de Suez
1876: Bell patenta el teléfono
1882: Empieza la construcción de la Sagrada Familia
1889: Se inaugura la Torre Eiffel
1895: Los Lumière proyectan cine ante el público
1903: Los hermanos Wright vuelan en avión
1912: Se hunde el Titanic
1917: Revolución rusa
1922: Descubren la tumba de Tutankamón
1928: Fleming descubre la penicilina
1930: Primer Mundial de fútbol
1937: Picasso pinta el «Guernica»
1945: Se crea la ONU
1953: Primera ascensión confirmada al Everest
1957: Se lanza el Sputnik, primer satélite artificial
1961: Yuri Gagarin viaja al espacio
1967: Se publica «Cien años de soledad»
1969: El ser humano pisa la Luna
1978: Se aprueba la Constitución española
1986: Accidente nuclear de Chernóbil
1989: Cae el Muro de Berlín
1992: Juegos Olímpicos de Barcelona
1996: Nace la oveja Dolly
2002: Empiezan a circular los billetes de euro
2007: Sale a la venta el primer iPhone
2010: España gana su primer Mundial masculino de fútbol
2012: Se anuncia el hallazgo del bosón de Higgs
2019: Se publica la primera imagen de un agujero negro
`.trim().split('\n').map((line) => {
  const at = line.indexOf(':');
  return { year: Number(line.slice(0, at)), text: line.slice(at + 2) };
});
