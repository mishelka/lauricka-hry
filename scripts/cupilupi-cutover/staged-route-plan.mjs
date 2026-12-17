// Intended cutover redirects for the offline rehearsal, not the live workflow.
const root="/lauricka-hry/";
const archive=root+"old";
const oldRouter=root+"react";
export const shortcuts={
  "yi.html":"yi","obojake.html":"obojake","slova-yi.html":"slova","ratanie.html":"ratanie",
};
const archivedRoutes=new Set([
  "ucet","zvuky","yi","obojake","slova","doplnovacky","doplnovacky/dtnl","doplnovacky/b",
  "cudzie","vybrane-opakovanie","vybrane-b","vybrane-m","vybrane-p","vybrane-r","vybrane-s",
  "vybrane-v","vybrane-z","ratanie","nasobenie-5","delenie-5","adaptivne-opakovanie",
  "kvietkova-pyramida","nasobenie-3","delenie-3","block-out",
]);

export function plannedRedirect(path) {
  if(path===root.slice(0,-1))return root;
  if(path===oldRouter||path===oldRouter+"/"||path===oldRouter+"/index.html")return root;
  if(path===archive)return archive+"/";
  if(!path.startsWith(root))return null;
  const local=path.slice(root.length);
  if(Object.hasOwn(shortcuts,local))return archive+"/"+shortcuts[local];
  if(path.startsWith(oldRouter+"/")){
    const route=path.slice(oldRouter.length+1).replace(/\/$/,"");
    if(archivedRoutes.has(route))return archive+"/"+route;
  }
  return null;
}

// This is used only by the static 404 page, never for an archive asset.
export function archivedFallback(path) {
  if(!path.startsWith(archive+"/"))return null;
  const route=path.slice(archive.length+1).replace(/\/$/,"");
  return archivedRoutes.has(route)?archive+"/?p="+encodeURIComponent(archive+"/"+route):null;
}

export function browser404Script(){
  const constants={root,archive,oldRouter,shortcuts};
  return `(()=>{const {root,archive,oldRouter,shortcuts}=${JSON.stringify(constants)};
const archivedRoutes=new Set(${JSON.stringify([...archivedRoutes])});
${plannedRedirect.toString()}
${archivedFallback.toString()}
const target=plannedRedirect(location.pathname)||archivedFallback(location.pathname);
if(target&&location.origin==="https://cupilupi-fixture.invalid")location.replace(target);})();`;
}
