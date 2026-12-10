var poligHellmanRandomPrimeWorker = new Worker('js/polig-hellman.big-random-prime.worker.js');
var primitiveRootWorker = new Worker('js/primitive-root.worker.js');
var poligHellman = new Worker('js/polig-hellman.main.worker.js');
var factorization = new Worker('js/polig-hellman.factorization.worker.js');
var shanksEcc = new Worker('js/shanks.ecc.main.worker.js');

shanksEcc.onmessage = function(e){
console.log(e.data);
}

var debugMode = function(){
poligHellmanRandomPrimeWorker.onmessage = function(e) {
powers = e.data.powers;
listOfPrimes = e.data.listOfPrimes;
prime = e.data.probPrime;
console.log(powers, listOfPrimes, prime);
console.log('простое число: ', bigInt2str(prime, 10), ', длина: ', bigInt2str(prime, 10).length );
}
primitiveRootWorker.onmessage = function(e){
console.log('примитивнй элемент: ', bigInt2str(e.data, 10));
primitive = e.data;
}

poligHellman.onmessage = function(e){
console.log('ответ воркера:', e.data);
}

factorization.onmessage = function(e) {
console.log('результат факторизации:', e.data);
}
}

var interfaceMode = function(){
$(function(){
$('.bigPrime .go').click(function(){
poligHellmanRandomPrimeWorker.postMessage({componentCount: 5, componentSize: 15, maxComponentPow: 10, millerRabinIterations: 500})
});

$('.powmod .go').click(function(){
h = expand(powMod(primitive, str2bigInt($(this).parent().children('input').val(), 10), prime), prime.length);
$('.powmod .result').html(bigInt2str(h, 10));
});
$('.sph .go').click(function(){
poligHellman.postMessage({g: primitive,h: h,p: prime, listOfPrimes: listOfPrimes, powers: powers})
});

poligHellmanRandomPrimeWorker.onmessage = function(e) {
powers = e.data.powers;
listOfPrimes = e.data.listOfPrimes;
prime = e.data.probPrime;
var factorizedStr = '';
primitiveRootWorker.postMessage({prime: prime, listOfPrimes: listOfPrimes, powers: powers});
$('.bigPrime .result').html(bigInt2str(prime, 10) + '<br>Длина: '+bigInt2str(prime, 10).length);
for(var i=0; i < powers.length; i++) {
factorizedStr += bigInt2str(listOfPrimes[i], 10) + '<sup>'+bigInt2str(powers[i], 10)+'</sup>'
factorizedStr += i!=powers.length-1 ? ' &middot; ' : '';
//alert(factorizedStr)
}
$('.factorized .result').html(factorizedStr);
}
primitiveRootWorker.onmessage = function(e){
$('.primitive .result').html(bigInt2str(e.data, 10));
primitive = e.data;
}

poligHellman.onmessage = function(e){
console.log('ответ воркера:', e.data);
$('.sph .result').html(bigInt2str(e.data, 10));
}

factorization.onmessage = function(e) {
console.log('результат факторизации:', e.data);
}
});
}
// ---------interfaceMode();
/*var args = {};
var ready = {};

var interval = setInterval(function(){
if(ready.primitive && ready.prime) {

var h = powMod(args.primitive, [1080, 0, 0], args.prime.probPrime);
console.log('результат возведения в степень', h)
poligHellman.postMessage({g:args.primitive, h:h, p:args.prime.probPrime, primes: args.prime.primes, powers: args.prime.powers});
console.log('передаваемые аргументы', {g:args.primitive, h:h, p:args.prime.probPrime, primes: args.prime.primes, powers: args.prime.powers})
clearInterval(interval);
}

}, 300);

poligHellmanRandomPrimeWorker.onmessage = function(e){
args.prime = e.data;
primitiveRootWorker.postMessage({prime: e.data.probPrime, primes: e.data.primes, powers: e.data.powers});
console.log('объект с простым и его элементы', e.data);
console.log('простое', e.data.probPrime, bigInt2str(e.data.probPrime,10));
ready.prime = true;
}

primitiveRootWorker.onmessage = function(e){
args.primitive = e.data;
console.log('примитивнй элемент', e.data);
ready.primitive = true;
}

poligHellman.onmessage = function(e){
console.log('бля', e.data);
}


var go = function(componentCount, componentSize, maxComponentPow, millerRabinIterations) {
poligHellmanRandomPrimeWorker.postMessage({componentCount:componentCount, componentSize:componentSize, maxComponentPow:maxComponentPow, millerRabinIterations:millerRabinIterations}); 
}

var plog = function(g,h,p, primes,powers){
poligHellman.postMessage({g:g, h:h, p:p, primes: primes, powers: powers});
}
 

var t;
poligHellmanRandomPrimeWorker.onmessage = function(e){
console.log('простое число', bigInt2str(e.data,10));
t = e.data;
primitiveRootWorker.postMessage({prime: e.data.probPrime, primes: e.data.primes, powers: e.data.powers});
};

primitiveRootWorker.onmessage = function(e){
console.log(e.data);
console.log('результат возведения в степень', powMod(e.data, [2323, 0], t.probPrime));
plog(e.data, powMod(e.data, [2323, 0], t.probPrime), t.probPrime, t.primes, t.powers);
}

function gohell(componentCount, componentSize, maxComponentPow, millerRabinIterations) {
poligHellmanRandomPrimeWorker.postMessage({componentCount:componentCount, componentSize:componentSize, maxComponentPow:maxComponentPow, millerRabinIterations:millerRabinIterations}); 
}
*/

function empty() {
poligHellmanRandomPrimeWorker.postMessage({componentCount: 2, componentSize: 15, maxComponentPow: 10, millerRabinIterations: 500})
primitiveRootWorker.postMessage({prime: prime, listOfPrimes: listOfPrimes, powers: powers})
h = expand(powMod(primitive, [1234], prime), prime.length)
poligHellman.postMessage({g: primitive,h: h,p: prime, listOfPrimes: listOfPrimes, powers: powers})
}
