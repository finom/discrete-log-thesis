onmessage = function(e){
postMessage(factorization(e.data)); //вызываем функцию и отправляем данные в родительский поток
}

importScripts('BigInt.js','helperslib.js');

/**
 * Факторизация 
 */

 var factorization = function(bigint, limit){
var i = expand(TWO, bigint.length);
   var listOfPrimes = [];
var powers = [];
var index;
var limit = limit || 100000; //если одно из чисел больше чем число limit, то выдаём ошибку и завершаем работу
var t = dup(bigint);
var divisionResult;
var j = 0; //вспомогательная переменная для того, чтоб цикл выполнился ровно на один раз больше, чем диктует условие
while (!greater(i, helpers.divide(bigint, TWO).q)){
index = helpers.indexOfBigInt(listOfPrimes, i);
divisionResult = helpers.divide(t, i);
if(equals(divisionResult.r, ZERO)){
if (index) {
index = helpers.bigInt2int(index);
powers[index] = add(powers[index], ONE);
} else {
listOfPrimes.push (i);
powers.push (dup(ONE));
}
t = divisionResult.q;

} else {
i = add(i, ONE);
}

if (greater(i, int2bigInt(limit, 50))) {
return {status: 'Делители слишком велики'};
}


}

if (listOfPrimes.length == 0) {
listOfPrimes.push (dup(bigint));
powers.push (dup(ONE));
}

return {listOfPrimes: listOfPrimes, powers: powers, status:'ok'};
}
