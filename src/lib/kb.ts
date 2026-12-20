// FarmLens knowledge base: pests and diseases of Nigerian smallholder crops with
// integrated pest management (IPM) steps. Sources: FAO fall armyworm IPM guide,
// IITA cassava pest work, CABI Plantwise factsheets. Prices are Dec 2026 NGN
// estimates per hectare including labour; users can edit them in the app.

export type CropId = "cassava" | "maize" | "tomato" | "cowpea" | "rice" | "yam" | "plantain" | "cocoa" | "other";
export type StepType = "cultural" | "biological" | "botanical";
/** [type, action, cost NGN/ha, alternative-to-previous?] */
export type StepTuple = [StepType, string, number, (1 | 0)?];
export interface Problem {
  id: string;
  crop: CropId;
  name: string;
  sci: string;
  sym: string[];
  thr: string;
  conv: { rounds: number; cost: number; ai: number; what: string };
  steps: StepTuple[];
  /** [action, cost NGN/ha, active ingredient kg/ha] */
  chem: [string, number, number] | null;
}

export const CROPS: Record<CropId, string> = {cassava:'Cassava',maize:'Maize',tomato:'Tomato',cowpea:'Cowpea',rice:'Rice',yam:'Yam',plantain:'Plantain and banana',cocoa:'Cocoa',other:'Other crop'};

/** FAO-56 crop coefficients (initial, mid-season, late) */
export const KC: Record<CropId, { ini: number; mid: number; end: number }> = {cassava:{ini:.3,mid:.8,end:.3},maize:{ini:.3,mid:1.2,end:.6},tomato:{ini:.6,mid:1.15,end:.8},cowpea:{ini:.4,mid:1.05,end:.6},rice:{ini:1.05,mid:1.2,end:.9},yam:{ini:.5,mid:1.1,end:.95},plantain:{ini:.5,mid:1.1,end:1.0},cocoa:{ini:1.0,mid:1.05,end:1.05},other:{ini:.5,mid:1.0,end:.8}};

export const KB: Problem[] = [
{id:'cmd',crop:'cassava',name:'Cassava mosaic disease',sci:'Cassava mosaic begomoviruses, spread by whitefly (Bemisia tabaci) and infected cuttings',
 sym:['Yellow-green mosaic patches','Twisted or distorted leaves','Stunted plant','Small leaflets'],
 thr:'No cure once infected. Act when you first see it: rogue plants in the first 3 months and never take cuttings from them.',
 conv:{rounds:2,cost:16000,ai:.15,what:'insecticide sprays against whitefly'},
 steps:[['cultural','Pull out and burn infected plants in the first 3 months, and replant with clean cuttings.',4000],['cultural','Next season, plant resistant improved varieties (for example TME 419 or IITA TMS lines) from a certified multiplier.',8000],['cultural','Keep cuttings only from healthy, symptom-free plants.',0]],
 chem:null},
{id:'cgm',crop:'cassava',name:'Cassava green mite',sci:'Mononychellus tanajoa',
 sym:['Fine yellow speckling on leaves','Shoot tips with tiny leaves (candlestick look)','Worse in dry season'],
 thr:'Damage peaks in the dry season and plants usually recover with rain. Treat only if shoot tips are dying.',
 conv:{rounds:2,cost:18000,ai:.1,what:'miticide sprays'},
 steps:[['biological','Protect the predatory mite Typhlodromalus aripo, released by IITA across West Africa. It lives in the shoot tips.',0],['cultural','Avoid broad-spectrum insecticides, which kill the predators and cause mite outbreaks.',0],['cultural','Plant early in the rains so plants are big before the dry season. Mulch to keep moisture.',3000]],
 chem:null},
{id:'cbb',crop:'cassava',name:'Cassava bacterial blight',sci:'Xanthomonas phaseoli pv. manihotis',
 sym:['Angular water-soaked leaf spots','Wilting leaves','Gum drops on stems','Shoot dieback'],
 thr:'Spreads in wet weather and through cuttings. Sprays are not economic.',
 conv:{rounds:2,cost:17000,ai:.8,what:'copper fungicide sprays'},
 steps:[['cultural','Cut off and burn affected shoots. Clean the cutlass between plants.',3000],['cultural','Use clean cuttings from healthy fields and plant tolerant varieties.',5000],['cultural','Rotate with cereals or legumes for one season and remove old cassava debris.',0]],
 chem:null},
{id:'cmb',crop:'cassava',name:'Cassava mealybug',sci:'Phenacoccus manihoti',
 sym:['Bunchy, crumpled shoot tips','Short gaps between leaves','White woolly insects on shoots'],
 thr:'Usually kept down by natural enemies. Treat only if tips bunch on more than a quarter of plants in the dry season.',
 conv:{rounds:2,cost:17000,ai:.12,what:'insecticide sprays'},
 steps:[['biological','Protect the parasitic wasp Anagyrus lopezi, which IITA released across Africa in the 1980s and which controls this pest.',0],['cultural','Mulch and add manure. Well-fed plants tolerate attack.',6000],['cultural','Use clean cuttings and avoid moving planting material from infested fields.',0]],
 chem:null},
{id:'faw',crop:'maize',name:'Fall armyworm',sci:'Spodoptera frugiperda',
 sym:['Ragged holes in young leaves (windowpanes)','Sawdust-like droppings in the whorl','Caterpillar with an upside-down Y on its head','Damaged cobs'],
 thr:'Scout 50 plants weekly in a W pattern. FAO guidance: act if more than 20% of young plants (up to knee height) have fresh damage. Older plants tolerate more.',
 conv:{rounds:3,cost:18000,ai:.2,what:'cypermethrin or similar sprays'},
 steps:[['cultural','Scout weekly. Crush egg masses and young caterpillars by hand.',4000],['cultural','Put a pinch of sand, wood ash or dry soil in the whorl of attacked plants.',2000],['cultural','Next season: plant early, intercrop with beans or cowpea, or use push-pull (Desmodium plus Brachiaria border).',5000],['biological','If above threshold: spray Bt (Bacillus thuringiensis) or a SfMNPV virus product into the whorl.',12000],['botanical','Or, instead of Bt, spray neem seed extract (homemade, 50 g crushed seed per litre) into the whorl in the late afternoon.',3000,1]],
 chem:['Emamectin benzoate, sprayed into the whorl only, if counts stay above threshold after the steps above.',14000,.01]},
{id:'msv',crop:'maize',name:'Maize streak virus',sci:'Spread by Cicadulina leafhoppers',
 sym:['Narrow yellow streaks along the veins','Stunted plant','Poor or no cobs'],
 thr:'No cure. Infection in the first 3 weeks causes big losses. Later infection matters less.',
 conv:{rounds:2,cost:17000,ai:.15,what:'insecticide sprays against leafhoppers'},
 steps:[['cultural','Plant streak-resistant varieties (most IITA and seed-company hybrids sold in Nigeria are).',3000],['cultural','Plant at the same time as neighbours and remove volunteer maize and grassy weeds around the field.',2000],['cultural','Pull out badly stunted young plants and replant gaps early.',2000]],
 chem:null},
{id:'nclb',crop:'maize',name:'Northern corn leaf blight',sci:'Exserohilum turcicum',
 sym:['Long cigar-shaped grey-green spots','Spots turn tan and merge','Starts on lower leaves'],
 thr:'Only damaging if spots reach the leaf above the cob before tasselling.',
 conv:{rounds:2,cost:20000,ai:1.6,what:'mancozeb sprays'},
 steps:[['cultural','Rotate with legumes and bury or remove crop residue.',2000],['cultural','Plant resistant hybrids next season.',3000],['biological','Where available, use a Trichoderma or Bacillus subtilis biofungicide.',10000]],
 chem:['One azoxystrobin-based spray, only if spots reach the cob leaf before tasselling.',16000,.15]},
{id:'tuta',crop:'tomato',name:'Tomato leafminer (Tuta absoluta)',sci:'Phthorimaea absoluta, called "tomato Ebola" after the 2016 outbreak',
 sym:['Clear blotch mines inside leaves','Black droppings inside mines','Small holes in fruit','Dried-up leaves'],
 thr:'Act as soon as more than a few moths per day appear in pheromone traps or mines show on 1 in 10 plants.',
 conv:{rounds:8,cost:20000,ai:.1,what:'weekly insecticide sprays'},
 steps:[['cultural','Raise seedlings under insect netting and destroy crop residue after harvest.',6000],['cultural','Hang pheromone traps (about 20 per hectare) to monitor and mass-trap moths.',15000],['cultural','Pick and burn mined leaves and fruit. Do not plant tomato, pepper or garden egg in the same field next.',4000],['biological','Spray Bt (Bacillus thuringiensis) on young larvae.',12000],['botanical','Neem oil or seed extract every 7 days at early infestation.',6000]],
 chem:['Chlorantraniliprole or spinosad, rotated, only if trap catches stay high. Never repeat the same product back to back.',18000,.02]},
{id:'eb',crop:'tomato',name:'Early blight',sci:'Alternaria solani',
 sym:['Brown spots with target-like rings','Yellow halo around spots','Starts on lower, older leaves','Leaves drop'],
 thr:'Treat when spots spread above the lowest third of the plant.',
 conv:{rounds:6,cost:18000,ai:1.6,what:'mancozeb sprays'},
 steps:[['cultural','Remove the lowest leaves and spotted leaves. Stake plants and mulch so soil does not splash.',5000],['cultural','Water at the base, not over the leaves, and rotate away from tomato and pepper for 2 years.',2000],['biological','Spray a Bacillus subtilis or Trichoderma biofungicide.',10000]],
 chem:['Copper hydroxide, or mancozeb on alternate weeks, only while the disease keeps climbing.',16000,1.0]},
{id:'lb',crop:'tomato',name:'Late blight',sci:'Phytophthora infestans',
 sym:['Dark water-soaked patches','White mould under leaves in wet weather','Brown greasy patches on fruit','Spreads very fast'],
 thr:'Can destroy a field in a week of cool wet weather. Act on the first patch.',
 conv:{rounds:6,cost:20000,ai:1.6,what:'fungicide sprays'},
 steps:[['cultural','Uproot and bury or burn infected plants at once, away from the field.',4000],['cultural','Widen spacing, prune for air flow and avoid evening watering.',3000]],
 chem:['Copper protectant before forecast rain. A systemic product (for example metalaxyl plus mancozeb) only in an active outbreak.',20000,1.2]},
{id:'tylcv',crop:'tomato',name:'Tomato yellow leaf curl virus',sci:'Spread by whitefly (Bemisia tabaci)',
 sym:['Leaves curl upwards and cup','Yellow leaf edges','Stunted plant','Few flowers or fruit'],
 thr:'No cure. Protect young plants, since early infection causes the biggest loss.',
 conv:{rounds:6,cost:18000,ai:.1,what:'insecticide sprays against whitefly'},
 steps:[['cultural','Raise seedlings under insect netting and plant tolerant varieties.',6000],['cultural','Pull out infected plants early and keep weeds down around the field.',3000],['cultural','Hang yellow sticky traps (about 40 per hectare).',8000],['botanical','Neem oil or soap solution sprays against whitefly on young plants.',6000]],
 chem:null},
{id:'bw',crop:'tomato',name:'Bacterial wilt',sci:'Ralstonia solanacearum',
 sym:['Whole plant wilts while leaves stay green','Brown inside the stem','Milky ooze when a cut stem is put in water'],
 thr:'No chemical cure. Remove plants to stop spread.',
 conv:{rounds:3,cost:18000,ai:1.0,what:'fungicide and bactericide drenches that do not work'},
 steps:[['cultural','Uproot wilted plants with the soil around the roots and destroy them.',3000],['cultural','Rotate for 3 years or more with maize, rice or other cereals.',0],['cultural','Use resistant varieties or graft onto resistant rootstock. Improve drainage.',10000]],
 chem:null},
{id:'maruca',crop:'cowpea',name:'Maruca pod borer',sci:'Maruca vitrata',
 sym:['Flowers and pods webbed together','Holes in pods with droppings','Caterpillars inside flowers'],
 thr:'Most damage is at flowering. Act if you find caterpillars in more than 1 in 10 flowers.',
 conv:{rounds:4,cost:17000,ai:.15,what:'insecticide sprays'},
 steps:[['cultural','Plant early-maturing varieties and plant at the same time as neighbours.',0],['cultural','Consider pod-borer-resistant Bt cowpea (SAMPEA 20-T, approved in Nigeria in 2019), which cuts sprays to about two.',6000],['botanical','Spray neem seed extract at flower bud stage and again at flowering.',5000],['biological','Or, instead of neem, a Bt (Bacillus thuringiensis) spray at flowering.',12000,1]],
 chem:['One targeted pyrethroid spray at peak flowering only if the threshold is passed.',15000,.05]},
{id:'aphid',crop:'cowpea',name:'Cowpea aphid',sci:'Aphis craccivora',
 sym:['Black insect colonies on shoots and pods','Curled young leaves','Sticky leaves or black sooty mould'],
 thr:'Ladybirds often clear them. Treat only on seedlings or under drought stress.',
 conv:{rounds:2,cost:15000,ai:.1,what:'insecticide sprays'},
 steps:[['biological','Leave ladybirds and hoverflies alone. They eat aphids.',0],['botanical','Spray mild soap solution or neem extract on colonies.',3000],['cultural','Use aphid-resistant varieties and avoid too much nitrogen.',0]],
 chem:null},
{id:'blast',crop:'rice',name:'Rice blast',sci:'Magnaporthe oryzae',
 sym:['Diamond-shaped spots with grey centres','Brown edges on spots','Rotten neck below the panicle','White empty grains'],
 thr:'Neck blast causes the big losses. Protect at booting if leaf blast is common.',
 conv:{rounds:3,cost:19000,ai:.3,what:'fungicide sprays'},
 steps:[['cultural','Do not over-apply urea. Split nitrogen into 2 or 3 doses.',0],['cultural','Plant resistant varieties (for example FARO lines bred for blast resistance) and clean seed.',4000],['cultural','Keep the field flooded where possible and burn or plough in infected straw.',2000]],
 chem:['One tricyclazole spray at booting only if leaf blast is widespread.',16000,.1]},
{id:'rymv',crop:'rice',name:'Rice yellow mottle virus',sci:'Spread by beetles and by contact',
 sym:['Yellow or orange mottling','Stunted plants','Few tillers','Poor, empty panicles'],
 thr:'No cure. Prevention only.',
 conv:{rounds:2,cost:17000,ai:.1,what:'insecticide sprays'},
 steps:[['cultural','Plant resistant varieties and plant at the same time as neighbours.',3000],['cultural','Plough in stubble and remove ratoons and wild rice that host the virus.',3000],['cultural','Pull out infected seedlings in the nursery.',2000]],
 chem:null},
{id:'yanth',crop:'yam',name:'Yam anthracnose',sci:'Colletotrichum gloeosporioides',
 sym:['Dark brown or black leaf spots','Leaves look scorched','Vines die back from the tips'],
 thr:'Worst on water yam (Dioscorea alata) in wet weather.',
 conv:{rounds:4,cost:18000,ai:1.6,what:'mancozeb sprays'},
 steps:[['cultural','Plant tolerant varieties (white yam is usually more tolerant than water yam) and clean seed yams.',6000],['cultural','Stake vines, rotate fields and burn infected vines after harvest.',4000]],
 chem:['Copper or mancozeb spray only in early outbreaks on susceptible varieties.',16000,1.0]},
{id:'bsig',crop:'plantain',name:'Black sigatoka',sci:'Pseudocercospora fijiensis',
 sym:['Dark streaks on leaves','Black spots with grey centres','Large areas of dead leaf'],
 thr:'Keep at least 8 healthy leaves at flowering for a good bunch.',
 conv:{rounds:6,cost:20000,ai:.5,what:'fungicide sprays'},
 steps:[['cultural','Cut off and lay down leaves that are more than half spotted (deleafing), every 2 to 4 weeks.',5000],['cultural','Improve spacing and drainage. Remove extra suckers.',3000],['cultural','Replant with resistant hybrids (for example IITA PITA or FHIA lines).',12000]],
 chem:null},
{id:'bpod',crop:'cocoa',name:'Cocoa black pod',sci:'Phytophthora megakarya and P. palmivora',
 sym:['Brown-black patch spreading over the pod','White powder on the patch in wet weather','Rotten beans'],
 thr:'Losses can pass half the crop in the rains if pods are left.',
 conv:{rounds:8,cost:22000,ai:1.0,what:'copper and metalaxyl sprays'},
 steps:[['cultural','Harvest every 1 to 2 weeks and remove and bury all black pods.',8000],['cultural','Prune cocoa and shade trees for light and air. Clear weeds.',8000],['biological','Trichoderma biofungicide where available.',12000]],
 chem:['Copper fungicide on pods at the start of the rains, 3 to 4 rounds instead of 8.',22000,.8]}
];

export const BY_ID: Record<string, Problem> = Object.fromEntries(KB.map((k) => [k.id, k]));
