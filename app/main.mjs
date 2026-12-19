import {mount} from './ridge-rivals/game.mjs';
import './ridge-rivals/ridge.css';
const root=document.querySelector('main');
try { mount(root,'./audio/'); }
catch (error) {
  console.error(error);
  root.textContent='Corgi Ridge needs WebGL 2. Enable hardware acceleration and reload.';
}
