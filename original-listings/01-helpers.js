/**
 * Этот файл содержит константы, переменные и функции, которые подключаются процессами
 */
 
const ZERO = int2bigInt(0,40,20);
const ONE = int2bigInt(1,1000);
const TWO = int2bigInt(2,5);
const THREE = int2bigInt(3,5);
const FOUR = int2bigInt(4,5);
const INF = 1/0;

/**
 * VERY_BIG_INT используется как костыль отсутствия возведения в степень,
 * собственную функцию написать можно, но по идее так будет быстрее.
 */
const VERY_BIG_INT = randBigInt(1500,1);

var helpers = {
/**
 * генерация случайного целого
 */
getRandomInt: function (max, min) {
var min = typeof min == 'undefined' ? 1 : min;
return Math.floor(Math.random() * (max - min)) + min;
},

//конвертация большого целого в int 
bigInt2int: function(bigint){
return parseInt(bigInt2str(bigint, 10),10);
}, 

//поиск в массиве array элемента element
indexOfBigInt: function(array, element){
for(var i = 0, l = array.length; i<l; i++) {
if(equals(array[i], element)) {
return int2bigInt(i,50);
}
}
},

//поиск совпадений в массиве array
findPair: function(array) {
for(var i = 0, l = array.length; i<l; i++) {
for(var j = 0, l = array.length; j<l; j++) {
if(i!=j && equals(array[i], array[j]) ) {
return [i, j];
}
}
}
}, 

/**
 * реализация алгоритма Гаусса по китайской теореме об остатках (Василенко, Теоретико числовые алгоритмы в криптографиистр. 294)
 * remainders — остатки от деления
 * modules — модули
 */
сhineseTheorem: function(remainders, modules){
var m = []; //массив чисел modules[0]*modules[1]*...*modules[l-1]/modules[i]
var mAll = dup(ONE); //число modules[0]*modules[1]*...*modules[l-1]
var b; //вспомогательная переменная
var x = dup(ZERO);
var l = remainders.length;

for(var i=0; i<l; i++, m.push(dup(one))); //цикл без тела; заполнение массива m единицами

for(var i=0; i<l; i++) {
mAll = mult(mAll, modules[i]);
for(var j=0; j<l; j++) {
m[i] = mult(m[i], i===j ? ONE : modules[j]);
}
}

for(var i=0; i<l; i++) {
b = inverseMod(m[i],modules[i]);
x = add(x, mult(b, mult(m[i], remainders[i]))); //x = x+b*m[i]*remainders[i]
x = mod(x, mAll);
}

return x;
},

//деление большого числа (q - результат, r - остаток)
divide: function(a, b){
var r = int2bigInt(1, bitSize(a), a.length);
var q = dup(r);
divide_(a,b,q,r);
return {r:r, q:q};
},

//a-b mod m
subMod: function(a,b,m){ 
if(greater(a,b)) {
return mod(sub(a,b), m);
} else {
return mod(sub(add(a, m),b), m);
}
},

// возведение в квадрат по модулю
squareMod: function(x, m){ 
var res = dup(x);
squareMod_(res, m);
return res;
},

//клонирование Javascript объекта 
cloneObject: function(obj) {
return JSON.parse(JSON.stringify(obj));
},

//распознавание квадратичности
quadraticResidue: function(x, p){
return equals(powMod(x, helpers.divide(sub(p, ONE), TWO).q, p), ONE);
},

//генерация простого модуля для эллиптической кривой
//для упрощения вычислений простое число будет иметь вид 4m+3
getRandomPrimeEcc: function(_bitSize){
var _bitSize = _bitSize > 49 || !_bitSize ? 49: _bitSize;
var prime;
while(true) {
prime = randTruePrime(_bitSize);
if(equals(helpers.divide(sub(prime, THREE), FOUR).r, ZERO)) {
return prime;
}
}
},

//взятие квадратного корня по модулю
sqrt: function(n, p){
var divideResult = helpers.divide(sub(p, THREE), FOUR);
if(equals(divideResult.r, ZERO)) {
return {
result: powMod(n, add(divideResult.q, ONE), p),
status: 'ok'
}
} else {
return {
status: 'p должно быть вида 4m+3'
}
}
},



/**
 * ро-метод Полларда
 */
pollardsRho: function(g,h,p){ 

var size = bitSize(p);
var pMinusOne = sub(p, ONE);
//s1, s2 используются в функции-оракуле
var s1 = powMod(TWO, Math.round(size/3), pMinusOne);
var s2 = powMod(TWO, Math.round(2*size/3), pMinusOne);
//основные переменные
var x1 = x2 = 1;
var a1 = a2 = b1 = b2 = 0;
//obj, obj1, obj2 - объекты {x, a, b}
var obj1, obj2; 
/**
 * функция-оракул
 */
var oracle = function(obj){
if(greater(obj.x,ZERO) && greater(s1,obj.x)) { //подгруппа S1
obj.x = mod(mult(obj.x, h), p);
//obj.a = obj.a;
obj.b = mod(add(obj.b, ONE), pMinusOne);
} else if(greater(obj.x,s1) && greater(s2,obj.x)) { //подгруппа S2
obj.x = mod(mult(obj.x, obj.x), p);
obj.a = mod(mult(obj.a, TWO),pMinusOne);
obj.b = mod(mult(obj.b, TWO),pMinusOne);
} else if(greater(obj.x,s2) && greater(pMinusOne,obj.x)) { //подгруппа S3
obj.x = mod(mult(obj.x, g), p);
obj.a = mod(add(obj.a, ONE), pMinusOne);;
//obj.b = obj.b;
}
return obj;
}

while (true)
{
obj1 = oracle({x: x1, a: a1, b: b1});
obj2 = oracle(oracle({x: x2, a: a2, b: b2}));
x1 = obj1.x, a1 = obj1.a, b1 = obj1.b;
x2 = obj2.x, a2 = obj2.a, b2 = obj2.b;
////////divide_(x,y,q,r) 
}


}

}
