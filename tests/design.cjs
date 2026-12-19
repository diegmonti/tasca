const assert=require('node:assert/strict')
const Design=require('../docs/design.js')

assert.equal(new Set(Design.palette.map(p=>p.color)).size,16)
for(const {color,name} of Design.palette){
 assert.ok(name&&Design.validColor(color))
 assert.equal(Design.color({theme:0,color}),color)
}
assert.equal(Design.ink('#757575'),'#FFFFFF')
assert.equal(Design.ink('#767676'),'#000000')
assert.equal(Design.ink('#00ff00'),'#000000')
assert.equal(Design.ink('#0000FF'),'#FFFFFF')
assert.equal(Design.color({color:'#fFaA00'}),'#fFaA00')
for(const value of [null,undefined,123,['#ffffff'],'#fff','#ffffff00','red','#ffffff;','fff000']){
 assert.equal(Design.validColor(value),false)
 assert.equal(Design.color({theme:0,color:value}),'#6540dc')
}

const ids=new Set(Design.icons.map(i=>i.id))
assert.equal(ids.size,Design.icons.length)
assert.ok(ids.size>=50&&ids.has('shopping-cart'))
assert.deepEqual([...new Set(Design.icons.map(i=>i.group))],
 ['Spesa','Ristorazione','Shopping','Salute','Mobilità','Casa','Tempo libero','Servizi','Generiche'])
for(const {id,name} of Design.icons){
 assert.ok(name&&Design.validIcon(id))
 assert.equal(Design.icon({theme:0,icon:id}),id)
 assert.match(Design.svg(id),/^<svg .*<\/svg>$/)
 assert.doesNotMatch(Design.svg(id),/script|href|on\w+=/i)
}
for(const value of ['constructor','__proto__','<script>',['coffee'],undefined]){
 assert.equal(Design.validIcon(value),false)
 assert.equal(Design.svg(value),Design.svg('credit-card'))
}
const themes=[0,1,2,3]
assert.deepEqual(themes.map(theme=>Design.icon({theme})),['shopping-basket','book-open','coffee','credit-card'])
assert.deepEqual(themes.map(theme=>Design.color({theme})),['#6540dc','#176d61','#ae4829','#345fae'])
console.log('Palette, contrasto, icone e temi precedenti OK')
