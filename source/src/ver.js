// every build asks for its files under its own number, so an old copy in the browser never mixes with a new one
import {DefaultLoadingManager} from 'three';
const f=window.fetch.bind(window),v='?v='+VER;
window.fetch=(u,o)=>f(typeof u=='string'&&!/^[a-z]+:|\?/.test(u)?u+v:u,o);
DefaultLoadingManager.setURLModifier(u=>/^[a-z]+:|\?/.test(u)?u:u+v);
