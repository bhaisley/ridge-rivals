// The game root includes the WebGL canvas, both touch pads and the menus.
// Keep it mounted through graphics resets, lane swaps and browser-initiated exits.
export function createFullscreen(root, doc, listen, changed, unavailable) {
  const enter=root.requestFullscreen||root.webkitRequestFullscreen;
  const leave=doc.exitFullscreen||doc.webkitExitFullscreen;
  const supported=!!enter&&!!leave&&(doc.fullscreenEnabled??doc.webkitFullscreenEnabled??true);
  const active=()=>(doc.fullscreenElement||doc.webkitFullscreenElement)===root;
  let busy=false,disposed=false;
  function refresh() {
    if(!disposed)changed(active());
  }
  if(supported) {
    listen(doc,'fullscreenchange',refresh);
    listen(doc,'webkitfullscreenchange',refresh);
  }
  async function toggle() {
    if(disposed||busy||!supported)return;
    busy=true;
    try {
      if(active())await leave.call(doc);
      else if(root.requestFullscreen)await enter.call(root,{navigationUI:'hide'});
      else enter.call(root);
    } catch {
      // A controller press or an embedded page might lack browser permission.
      if(!disposed)unavailable();
    } finally {
      busy=false;
      if(disposed&&active())exit();
    }
  }
  function exit() {
    try{leave.call(doc)?.catch(()=>{});}catch{/* The browser may already have left. */}
  }
  return {supported,active,toggle,dispose(){disposed=true;if(active()&&!busy)exit();}};
}
