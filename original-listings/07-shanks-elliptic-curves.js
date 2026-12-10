/**
 * Решение задачи дискретного логарифмирования метдом Шенкса в поле эллиптических кривых
 * instanceEcc - экземпляр класса Ecc, включающий кривую и модуль p
 * мы решаем задачу A = yB
 */
var shanksEcc = function(instanceEcc, A, B){
var bOrder = instanceEcc.pointOrder(B);//порядок точки B
var q, qB;
var bigSteps = [], smallSteps = [];

//поиск совпадений в массивах малых и больших шагов
var findPair = function(s, b){

}

if(bigInt2str(bOrder, 2).length > 14) {
return {status: 'порядок точки B слишком велик, вычисление логарифма невозможно на обычном компьютере'}
}

bOrder = helpers.bigInt2int(bOrder); //преобразование к int
q = Math.ceil(Math.sqrt(bOrder))+100000; //корень из порядка + 1
qB = instanceEcc.multiply(B, int2bigInt(q, 100));

smallSteps.push(helpers.cloneObject(A));
bigSteps.push(helpers.cloneObject(qB));
iB = helpers.cloneObject(B);
jB = helpers.cloneObject(qB);
for(var i = 1; i < q; i++) {
smallSteps.push(instanceEcc.add(A, iB));
iB = instanceEcc.add(iB, B);
jB = instanceEcc.add(jB, qB);
bigSteps.push(helpers.cloneObject(jB));
}

for(var i = 0; i < q; i++) {
for(var j = 0; j < q; j++) {
//console.log(smallSteps[i], bigSteps[j])
if(instanceEcc.equals(smallSteps[i], bigSteps[j])) {
return {status: 'ok', result: i*q-j};
}
}
}
}
