onmessage = function(e){
with(e.data) {
postMessage(findPrimitiveRoot(prime, listOfPrimes, powers)); //вызываем функцию и отправляем данные в родительский поток
}
}

importScripts('BigInt.js','helperslib.js');

/**
 * Нахождение первообразного корня
 * prime - простое число
 * listOfPrimes - делители этого prime-1
 * powers - стерени чисел listOfPrimes
 */
var findPrimitiveRoot = function(prime, listOfPrimes, powers){
var primitive = expand(TWO, 20); //образующий элемент; начинаем с двойки
var multipliers = []; //набор элементов (p-1)/q[i], где p - простое
var l = listOfPrimes.length; //количество множителей
var fiPrime = sub(prime, ONE); //p-1
var r = int2bigInt(1, bitSize(prime), prime.length); //требуется для вычисления частного (остаток от деления)
var q = dup(r); //требуется для вычисления частного (частное)

for(var i = 0; i<l; i++) { 
divide_(fiPrime,listOfPrimes[i],q,r); 
multipliers.push(dup(q));
}

//создаем элементы набор элементов (p-1)/q[i]
/*for(var i = 0; i<l; i++) {
for(var j = 0; j<l; j++) {
mult_(multipliers[i], 
powMod(listOfPrimes[j], 
i === j ? sub(powers[j], ONE) : powers[j],
VERY_BIG_INT)
 )
}
}*/

//цикл, в котором перебираем всевозможные примитивные элементы
var j =1;
loop: while(true) {  j++;if(!(j%10000)) postMessage(j);
for(var i = 0; i<l; i++) {
if(equals(powMod(primitive,multipliers[i],prime), ONE)) {
primitive = add(primitive, ONE);

continue loop;
}
}
return primitive;
}
}
