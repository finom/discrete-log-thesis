onmessage = function(e){
with(e.data) {
postMessage(poligHellman(g,h,p, listOfPrimes, powers)); //вызываем функцию и отправляем данные в родительский поток
}
}

importScripts('BigInt.js','helperslib.js');

/**
 * Релизация алгоритма Полига-Хеллмана 
 * g - примитивный элемент
 * h - результат возведения в неизвестную степень
 * p - модуль (простое число)
 * listOfPrimes - список простых чисел, составляющих p-1
 * powers - список степеней listOfPrimes
 */

 var poligHellman = function(g,h,p,listOfPrimes,powers){//Триболг, стр. 128 (a=g, c=h, q=p)

var inverseG = expand(inverseMod(g,p), p.length), //g^-1
l = listOfPrimes.length,
pMinusOne = expand(sub(p, ONE), p.length),
om = [],
table = [],
factors = [],
unitMatrix = [], //единичная матрица
сhineseResult = [], //результаты выполнения китайской теоремы для предварительных расчетов
c = [],
m = [],
mi = [],
t = null,
t_pow = null,
pow = null,
bigIntJ = null,
r = int2bigInt(1, bitSize(pMinusOne), p.length), //требуется для вычисления частного (остаток от деления)
q = dup(r), //требуется для вычисления частного (частное)
x = expand(ZERO, p.length),
primeInt = null,
powerInt = null;

// требуется для корректной работы функции powMod 
h = expand(h,p.length); 
for (var i=0; i<l; i++) {
listOfPrimes[i] = expand(listOfPrimes[i],p.length)
}

for (var i=0; i<l; i++) {
divide_(pMinusOne,listOfPrimes[i],q,r); 
om.push(powMod(g,q,p));
table.push([]);
primeInt = helpers.bigInt2int(listOfPrimes[i]);
for (var j=0; j<primeInt; j++) {
bigIntJ = int2bigInt(j, 50);
table[i].push(powMod(om[i],bigIntJ,p));
}


unitMatrix.push([]); //заодно строим единичную матрицу
for (var j=0; j<l; j++) {
unitMatrix[i].push(i===j ? dup(ONE): dup(ZERO));
}

factors.push(powMod(listOfPrimes[i],powers[i],p)); //заодно строим массив listOfPrimes[i]^powers[i]
}

for (var i=0; i<l; i++) { //предварительная работа для китайской теоремы об остатках
 сhineseResult.push(helpers.сhineseTheorem(unitMatrix[i], factors));
}

for (var i=0; i<l; i++) {
listOfPrimes[i] = expand(listOfPrimes[i], p.length)
c.push([]);
c[i][0] = expand(h, p.length);
m.push([]);
divide_(pMinusOne,listOfPrimes[i],q,r);
t = powMod (c[i][0], q, p);
mi[i] = expand(helpers.indexOfBigInt(table[i],t),p.length); 

m[i][0] = expand(mi[i], p.length);
pow = helpers.bigInt2int(powers[i]);

bigIntJ = expand(ONE, p.length); 
for (var j=1; j<pow; j++) {
t_pow = powMod(listOfPrimes[i], sub(bigIntJ, ONE), p);
c[i][j] = multMod(c[i][j-1], powMod(inverseG, mult(m[i][j-1], t_pow),p), p);


divide_(pMinusOne, powMod(listOfPrimes[i], add(bigIntJ, ONE), p),q,r);
t = powMod (c[i][j], q, p);

m[i][j] = helpers.indexOfBigInt(table[i],t);

t_pow = powMod(listOfPrimes[i], bigIntJ, p);
add_(mi[i], mult(m[i][j], t_pow));
add_(bigIntJ, ONE);

} 
x = mod(add(x, mult(сhineseResult[i], mi[i])),pMinusOne);
//add_(x, mult(сhineseResult[i], mi[i]));
//mod_(x, pMinusOne);
}
return x;
}
