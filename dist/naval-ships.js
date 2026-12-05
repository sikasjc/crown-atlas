// The campaign economy and battle simulation share hull identity and durability.
export const SHIP_TYPES = {
  cog: {name:'圆帆商船',price:55,maxHp:90,speed:6.5,power:11,crew:24,role:'吃水稳健的沿岸货船，适合跨港贸易'},
  galley: {name:'长桨战舰',price:90,maxHp:110,speed:9,power:20,crew:36,role:'航速迅捷的轻战船，擅追击海盗与护航'},
  carrack: {name:'楼式重帆舰',price:145,maxHp:155,speed:7,power:32,crew:52,role:'船体厚重、火力最强的主力旗舰'}
};
