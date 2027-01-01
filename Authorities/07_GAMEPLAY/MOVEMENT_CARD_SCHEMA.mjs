/**
 * XANADU Movement Card authoring contract.
 * Stores references to authored base movement assets; never gameplay procedurals.
 */
export const SCHEMA_ID = "xanadu.character-movement";
export const SCHEMA_VERSION = "1.0.0";
export const PACKAGE_EXTENSION = ".xmove";
export const HUMANOID_SKELETON_ID = "xanadu.humanoid";
export const JOINT_MAP_VERSION = "2.0.0";
export const SUPPORTED_SOURCE_SCHEMAS = Object.freeze({
  characterMovement: "xanadu.movedata.character",
  runtimeCache: "xanadu.runtime.movement-cache"
});
const FORBIDDEN_KEYS = new Set([
  "modifiers","modifier","modifierDefinitions","modifierActivation","modifierState",
  "modifierWeights","previewStacks","activeModifiers","proceduralModifierOutput"
].map(key=>key.toLowerCase()));
const isObject = value => !!value && typeof value === "object" && !Array.isArray(value);
const text = value => typeof value === "string" && value.trim().length > 0;
const finiteTree = value => {
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(finiteTree);
  if (isObject(value)) return Object.values(value).every(finiteTree);
  return true;
};
function scanForbidden(value,path,add) {
  if (Array.isArray(value)) { value.forEach((item,index)=>scanForbidden(item,path+"["+index+"]",add)); return; }
  if (!isObject(value)) return;
  for (const [key,child] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.has(key.toLowerCase())) add(path+"."+key,"Gameplay procedural modifier data is forbidden in Movement Cards and movement assets.");
    scanForbidden(child,path+"."+key,add);
  }
}
export function createEmptyMovementCard() {
  return {
    schema:SCHEMA_ID,schemaVersion:SCHEMA_VERSION,id:"",name:"",description:"",
    rig:{skeletonId:HUMANOID_SKELETON_ID,jointMapVersion:JOINT_MAP_VERSION},
    assets:[],
    profiles:{default:{idle:null,walk:null,jog:null,run:null,turnLeft:null,turnRight:null,turnBack:null}},
    compiler:{format:"XANADU-MOVEMENT-CARD",runtimeReady:false}
  };
}
export function validateMovementSource(source) {
  const errors=[],add=(path,message)=>errors.push({path,message});
  if (!isObject(source)) return [{path:"$",message:"Movement source must be an object."}];
  scanForbidden(source,"$",add);
  if (source.schema!==SUPPORTED_SOURCE_SCHEMAS.characterMovement) add("schema","Unsupported authored character-movement source schema.");
  if (source.version!==4) add("version","Only clean base movement export version 4 is supported.");
  if (!isObject(source.parameters)) add("parameters","Base movement parameters are required.");
  else if (!finiteTree(source.parameters)) add("parameters","Movement parameters must contain only finite numeric values and JSON data.");
  if (!isObject(source.cycles)) add("cycles","Authored gait cycle selections are required.");
  else for (const key of ["walk","jog"]) if (!text(source.cycles[key])) add("cycles."+key,"Cycle selection is required.");
  if (!Number.isInteger(source.cycleLengthSteps)||source.cycleLengthSteps<1||source.cycleLengthSteps>16) add("cycleLengthSteps","Cycle length must be a whole number from 1 to 16 steps.");
  if (!isObject(source.runtimeCache)) add("runtimeCache","A compiled base movement cache is required.");
  else {
    const cache=source.runtimeCache;
    if (cache.schema!==SUPPORTED_SOURCE_SCHEMAS.runtimeCache||cache.version!==4) add("runtimeCache","Runtime cache must use the clean movement-cache version 4 contract.");
    if (!Array.isArray(cache.tracks)) add("runtimeCache.tracks","Runtime cache tracks must be an array.");
    else cache.tracks.forEach((track,index)=>{
      if (!isObject(track)||!text(track.track)||!text(track.section)||!text(track.parameter)||!Number.isFinite(track.baseValue)||!isObject(track.impulses)) add("runtimeCache.tracks["+index+"]","Track entry is incomplete or malformed.");
    });
  }
  if (source.compiler && source.compiler.runtimeReady!==false) add("compiler.runtimeReady","Source movement data cannot claim runtime readiness.");
  return errors;
}
export function validateMovementCard(card) {
  const errors=[],add=(path,message)=>errors.push({path,message});
  if (!isObject(card)) return [{path:"$",message:"Movement Card must be an object."}];
  scanForbidden(card,"$",add);
  if(card.schema!==SCHEMA_ID) add("schema","Unsupported Movement Card schema.");
  if(card.schemaVersion!==SCHEMA_VERSION) add("schemaVersion","Unsupported Movement Card version.");
  if(!text(card.id)) add("id","Movement Card ID is required.");
  if(!text(card.name)) add("name","Movement Card name is required.");
  if(typeof card.description!=="string") add("description","Description must be text.");
  if(!isObject(card.rig)) add("rig","Rig compatibility declaration is required.");
  else {
    if(card.rig.skeletonId!==HUMANOID_SKELETON_ID) add("rig.skeletonId","Unsupported skeleton ID; expected "+HUMANOID_SKELETON_ID+".");
    if(card.rig.jointMapVersion!==JOINT_MAP_VERSION) add("rig.jointMapVersion","Unsupported joint-map version; expected "+JOINT_MAP_VERSION+".");
  }
  const ids=new Set();
  if(!Array.isArray(card.assets)) add("assets","Assets must be an array of versioned source references.");
  else {
    card.assets.forEach((asset,index)=>{
      const path="assets["+index+"]";
      if(!isObject(asset)){add(path,"Asset reference must be an object.");return;}
      if(!text(asset.id)) add(path+".id","Asset reference ID is required.");
      else if(ids.has(asset.id)) add(path+".id","Duplicate asset reference ID.");
      else ids.add(asset.id);
      if(asset.kind!=="xanadu.movedata.character") add(path+".kind","Asset kind must reference authored character movement data.");
      if(!text(asset.version)) add(path+".version","Asset version is required.");
      if(!isObject(asset.source)||!text(asset.source.uri)) add(path+".source.uri","A stable source URI or repository-relative path is required.");
      if(asset.sha256!==undefined&&!/^[a-f0-9]{64}$/i.test(asset.sha256)) add(path+".sha256","Optional SHA-256 must contain 64 hexadecimal characters.");
    });
  }
  if(!isObject(card.profiles)||!Object.keys(card.profiles).length) add("profiles","At least one authored base movement profile is required.");
  else for(const [profileId,profile] of Object.entries(card.profiles)){
    const path="profiles."+profileId;
    if(!text(profileId)||!isObject(profile)){add(path,"Movement profile must be an object with a stable ID.");continue;}
    for(const slot of ["idle","walk","jog","run","turnLeft","turnRight","turnBack"]){
      const ref=profile[slot];
      if(ref===null||ref===undefined) continue;
      if(!isObject(ref)) {add(path+"."+slot,"Movement slot must be an asset/profile reference or null.");continue;}
      if(!ids.has(ref.assetId)) add(path+"."+slot+".assetId","Movement slot references an asset not declared by this card.");
      if(!text(ref.profile)) add(path+"."+slot+".profile","Movement source profile name is required.");
    }
  }
  if(!isObject(card.compiler)||card.compiler.format!=="XANADU-MOVEMENT-CARD"||card.compiler.runtimeReady!==false) add("compiler","Movement Card source must remain not runtime-ready.");
  return errors;
}
export function normalizeImportedMovementCard(input) {
  if(!isObject(input)) throw new TypeError("Imported Movement Card must be a JSON object.");
  if(input.schema!==SCHEMA_ID) throw new TypeError("Unsupported Movement Card schema.");
  if(input.schemaVersion!==SCHEMA_VERSION) throw new TypeError("Only Movement Card version "+SCHEMA_VERSION+" is supported.");
  const errors=validateMovementCard(input);
  if(errors.length) throw new TypeError("Invalid Movement Card: "+errors.map(x=>x.path).join(", "));
  return structuredClone(input);
}
export function createMovementAssetReference({id,uri,version="4",sha256}) {
  return {id,kind:"xanadu.movedata.character",version,source:{uri},...(sha256?{sha256}:{})};
}
