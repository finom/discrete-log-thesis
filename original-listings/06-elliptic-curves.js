//инициализация класса эллиптической кривой
var Ecc = function(curve, p) {
this.p = p,
this.curve = {},
this.curve.a = curve.a || dup(ZERO),
this.curve.b = curve.b || dup(ZERO);
}
//добавление в класс методов
Ecc.fn = Ecc.prototype = {
//является ли точка бесконечно удаленной
isZeroPoint: function(P){
return P.x == INF && P.y == INF;
},

//равны ли две точки
equals: function(P, Q){
return P.x == Q.x && P.y == Q.y;
},

//сложение двух точек
add: function(P, Q){ //Это не константы, это точки
var x1 = P.x, y1 = P.y, x2 = Q.x, y2 = Q.y;
var x3, y3;
var point;
var p = this.p;
var subMod = helpers.subMod, 
squareMod = helpers.squareMod;

if(equals(x1, x2) && equals(y1, y2)) {
point = this.doubling(P);
x3 = point.x;
y3 = point.y;
} else if(equals(x1, x2)) {
x3 = INF;
y3 = INF;
} else if (this.isZeroPoint(P)) {
x3 = x2;
y3 = y2;

} else if(this.isZeroPoint(Q)){
x3 = x1;
y3 = y1;
} else {

x3 = subMod(x2, x1, p);
x3 = inverseMod(x3, p);
x3 = multMod(x3, subMod(y2, y1, p), p);
x3 = squareMod(x3, p);
x3 = subMod(subMod(x3, x1, p), x2, p);

y3 = subMod(x2, x1, p);
y3 = inverseMod(y3, p);
y3 = multMod(y3, subMod(y2, y1, p), p);
y3 = multMod(y3, subMod(x1, x3, p), p);
y3 = subMod(y3, y1, p);
}

return {x: x3, y: y3}
},

//удвоение точки
doubling: function(P){
var x1 = P.x, y1 = P.y,
a = this.curve.a, p = this.p;
var x3, y3;
var subMod = helpers.subMod, 
squareMod = helpers.squareMod;

if(y1 == INF) {
x3 = x1;//subMod(ZERO, multMod(TWO, x1, p), p);
y3 = y1;//subMod(ZERO, y1, p);
} else {
x3 = inverseMod(multMod(TWO, y1, p), p)
x3 = multMod(x3, mod(add(mult(THREE, mult(x1, x1)), a), p), p);
x3 = squareMod(x3, p);
x3 = subMod(x3, multMod(TWO, x1, p), p);

y3 = inverseMod(multMod(TWO, y1, p), p);
y3 = multMod(y3, mod(add(mult(THREE, mult(x1, x1)), a), p), p);
y3 = multMod(y3, subMod(x1, x3, p), p);
y3 = subMod(y3, y1, p);
}
return {x: x3, y: y3}
},

//умножение точки на число
multiply: function(P, n){
var bitN = bigInt2str(n, 2);
var x1 = P.x, y1 = P.y;
var res = {x: INF, y: INF}; //бесконечно удаленная точка
var t = helpers.cloneObject(P);

for(var i=bitN.length-1; i+1; i--) { 
if(+bitN[i]) {
res = this.add(res, t);
}
t = this.doubling(t);
}
return res;
},

//вычисление порядка точки наивным методом (методом перебора) для проверки корректности следующего метода 
naivePointOrder: function(P){
var res;
var t = helpers.cloneObject(P);

for(var i = 2; !res; i++) {
t = this.add(t, P);
if(this.isZeroPoint(t)) {
res = int2bigInt(i, 1000);
}
}
return res;

},

//вычичление порядка точки методом пошагового удвоения и сравнения. Колиество шагов в два раза меньше чем в предыдущем методе
pointOrder: function(P){
var res;
var t1 = this.doubling(P);
var t2 = this.doubling(t1);
var P2 = this.doubling(P);
for(var i = 2;; i++) {
if(this.isZeroPoint(t1) || this.equals(t1, t2)) {
res = i;
break;
} else if (this.isZeroPoint(t2)) {
res = i*2;
break;
}
t1 = this.add(t1, P);
t2 = this.add(t2, P2);
}
return int2bigInt(res, 1000);
},

//генерация случайной точки
getRandomPoint: function(){
var p = this.p;
var a = this.curve.a;
var b = this.curve.b;
var pSize = bitSize(p);
var x;
var sqrtResult;
var probSquareY;
while(true) {
x = mod(randBigInt(pSize), p);
probSquareY = powMod(x, THREE, p);
probSquareY = add(probSquareY, mult(x, a));
probSquareY = mod(add(probSquareY, b), p);
if(helpers.quadraticResidue(probSquareY, p) && (sqrtResult = helpers.sqrt(probSquareY, p).result)) {
return {x: x, y: sqrtResult}
}
}
}

}
