// Intended cutover redirects as a pure function for release testing.
// Do not install this in the live Pages workflow before the release gate.
const root="/lauricka-hry/";
const archive="/lauricka-hry/old";
const oldRouter="/lauricka-hry/react";
const shortcuts=new Map([
  ["yi.html","yi"],
  ["obojake.html","obojake"],
  ["slova-yi.html","slova"],
  ["ratanie.html","ratanie"],
]);
const blackbox=/^[a-z0-9-]+(?:\/[a-z0-9-]+)*\/?$/;

export function plannedRedirect(path) {
  if(path===root.slice(0,-1))return root;
  if(path===oldRouter||path===oldRouter+"/"||path===oldRouter+"/index.html")return root;
  if(path===archive)return archive+"/";
  if(!path.startsWith(root))return null;
  const shortcut=shortcuts.get(path.slice(root.length));
  if(shortcut)return archive+"/"+shortcut;
  if(path.startsWith(oldRouter+"/")){
    const local=path.slice(oldRouter.length+1);
    if(blackbox.test(local))return archive+"/"+local.replace(/\/$/,"");
  }
  return null;
}
