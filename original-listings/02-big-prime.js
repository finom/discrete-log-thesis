onmessage = function(e){
with(e.data) {
postMessage(searchPrime(componentCount, componentSize, maxComponentPow, millerRabinIterations)); //вызываем функцию и отправляем данные в родительский поток
}
}

importScripts('BigInt.js','helperslib.js');

var getRandomInt = helpers.getRandomInt;

/**
 * Случайная генерация простого числа с малыми делителями для алгоритма Полига-Хеллмана 
 * componentCount - количество простх чисел, составляющих результат (не учитывая двойки)
 * componentSize - размер простых чисел, составляющих результирующее число (в битах)
 * maxComponentPow - максимальная степень числа maxComponent (1..maxComponentPow)
 * millerRabinIterations - количество итераций алгоритма Миллера-Рабина
 */
var searchPrime = function(componentCount, componentSize, maxComponentPow, millerRabinIterations) {
var steps = 0; //количество шагов, которые проходит основной цикл приложения
var data; //объект, состоящий из вероятно простого большого числа, из небольших простых чисел, составляющих его, из степеней этих чисел
/**
 * функция, генерирующая большое число с малыми делителями
 */
var generateProbPrime = function(componentCount, componentSize, maxComponentPow) {
var data = {
probPrime: dup(ONE), //генерируемое большое число
listOfPrimes: [], //список простых чисел, составляющих probPrime
powers: [],//список степеней listOfPrimes
steps: null//количество шагов
}

/**
 * Функция, модифицирующая data
 * prime - небольшое простое число
 */
var pushToData = function(prime){
var pow = int2bigInt(getRandomInt(maxComponentPow), 25); //генерируем степень
var index = helpers.indexOfBigInt(data.listOfPrimes, prime); //есть ли уже такое простое число в наборе 
if(index) {
index = helpers.bigInt2int(index);
data.powers[index] = add(data.powers[index], pow);
j++;
} else {
data.listOfPrimes.push(prime); //вставляем в массив простых чисел элемент
data.powers.push(int2bigInt(getRandomInt(maxComponentPow), 15,5)); //генерируем и вставляем в массив степеней простых чисел элемент

data.probPrime = mult(data.probPrime, //умножаем вероятно простое число на... 
powMod(
data.listOfPrimes[i-j], //...простое число...
data.powers[i-j], //в полученной степени
VERY_BIG_INT)
);
}
}

for(var i = j = 0; i<componentCount-j; i++) {
pushToData(randTruePrime(componentSize));
}

pushToData(TWO); //добаляем к множителям двойку для поддержки четности
data.probPrime = add(data.probPrime, ONE); //прибавляем единицу к сгенерированному числу

return data;
}

/**
 * проверка на соответствию произведения компонентов
 */
var checking = function() { 

for (var i=0, x = expand(ONE, data.probPrime.length); i<data.listOfPrimes.length; i++) {
x = mult(x, powMod(data.listOfPrimes[i], data.powers[i], VERY_BIG_INT));
}

return equals(add(x, ONE), data.probPrime);
}

/**
 * функция, многоразово повторяющая тест Миллера-Рабина для увеличения вероятности,
 * что число probPrime является прсотым (исходя из теоремы Рабина о числе свидетелей составного числа)
 * rounds - количество раундов
 */
var specialMillerRabin = function(probPrime, rounds){
var baseSize = bitSize(probPrime) - 1; //размер свидетеля простоты в битах
for(var i = 0; i<rounds; i++) {
if(!millerRabin(probPrime,randBigInt(baseSize))) {
return false;
}
}
return true;
}


/**
 * главный цикл
 */
while(true) {
data = generateProbPrime(componentCount, componentSize, maxComponentPow);
if (specialMillerRabin(data.probPrime, millerRabinIterations) && checking()) {
data.steps = steps;
return data;
}
steps++;
}
}
