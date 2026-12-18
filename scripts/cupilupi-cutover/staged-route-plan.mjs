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
  if(path===oldRouter||path===archive)return path+"/";
  if(!path.startsWith(root))return null;
  const local=path.slice(root.length);
  if(Object.hasOwn(shortcuts,local))return oldRouter+"/"+shortcuts[local];
  return null;
}

// Reconstruct known legacy and archive routes only, within their own bases.
export function archivedFallback(path) {
  const parent=[oldRouter,archive].find(base=>path.startsWith(base+"/"));
  if(!parent)return null;
  const route=path.slice(parent.length+1).replace(/\/$/,"");
  return archivedRoutes.has(route)?parent+"/?p="+encodeURIComponent(parent+"/"+route):null;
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
