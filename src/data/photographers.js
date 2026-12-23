import homepagePreviews from './homepage-previews.json' with { type: 'json' };
﻿import { photographerBranding } from './photographer-branding.js';

// Public package information gathered from each provider's own pricing page.
// Prices and inclusions are a point-in-time summary; link to the provider for current details.
const originalPhotographers = [
  {
    id: 'nyc-headshot-studio', name: 'NYC Headshot Studio', subtitle: 'Professional headshots & portraits', monogram: 'NYC', city: 'New York', neighborhood: 'Upper East Side',
    description: 'Guided sessions with posing and expression coaching, live image review, and a choice of gray or black background.',
    specialties: ['Business headshots', 'Personal branding'], settings: ['Studio'], checked: 'Oct 2026', source: 'https://www.nycheadshotstudio.com/rates', startingPrice: 295,
    featuredPackage: { name: 'Just the Basics', price: 295, editedImages: 1, summary: '15 min · 1 finished image' },
    packages: [
      { name: 'Just the Basics', price: 295, editedImages: 1, looks: 1, kinds: ['Mini session', 'Single look'], summary: 'Up to 15 min; 1 image included; additional images $150 each.' },
      { name: 'Back to Work', price: 545, editedImages: 1, looks: 2, kinds: ['Multi-look'], summary: '$350 session fee plus $195 per image; up to 30 min.' },
      { name: 'Executive Unlimited', price: 890, editedImages: 1, looks: 3, kinds: ['Multi-look'], summary: '$695 session fee plus $195 per image; unlimited looks and time.' },
      { name: 'Branding Session', price: 1195, editedImages: 1, looks: 3, kinds: ['Personal branding', 'Multi-look'], summary: '$1,000 session fee plus $195 per image; lighting and location variety.' },
    ],
  },
  {
    id: 'new-york-headshots', name: 'New York Headshots', subtitle: 'Individual and corporate portraits', monogram: 'NYH', city: 'New York', neighborhood: 'Midtown Manhattan',
    description: 'Flat-rate individual packages in studio or at your NYC office, with color-corrected images and retouched finals.',
    specialties: ['Business headshots', 'Personal branding', 'Team headshots'], settings: ['Studio', 'On-location'], checked: 'Oct 2026', source: 'https://newyorkheadshots.com/corporate-headshot-pricing', startingPrice: 380,
    featuredPackage: { name: 'Professional', price: 380, editedImages: 1, summary: '30 min · 1 look · 1 retouched final' },
    packages: [
      { name: 'Professional', price: 380, editedImages: 1, looks: 1, kinds: ['Mini session', 'Single look'], summary: 'Up to 30 min, 5 color-corrected images, 1 high-end retouched image.' },
      { name: 'Executive', price: 450, editedImages: 2, looks: 2, kinds: ['Multi-look'], summary: 'Up to 1 hour, 2 looks, 10 color-corrected images, 2 retouched images.' },
      { name: 'Brand', price: 1400, editedImages: 7, looks: 4, kinds: ['Personal branding', 'Multi-look'], summary: 'Up to 2 hours, 4 looks, makeup artist, 7 retouched images.' },
      { name: 'Team sessions', price: 2000, editedImages: 0, looks: 1, kinds: ['Team headshots'], summary: 'Team pricing starts at $2,000; quote depends on headcount, hours, and location.' },
    ],
  },
  {
    id: 'jeffrey-hornstein', name: 'Jeffrey Hornstein', subtitle: 'Headshot photographer', monogram: 'JH', city: 'New York', neighborhood: 'Midtown Manhattan',
    description: 'Private studio near Madison Square Garden, guided sessions, wardrobe changes, and a password-protected online gallery.',
    specialties: ['Business headshots', 'Actor headshots', 'Personal branding'], settings: ['Studio'], checked: 'Oct 2026', source: 'https://www.jeffreyhornstein.com/rates', startingPrice: 295,
    featuredPackage: { name: 'Mini Headshot', price: 295, editedImages: 1, summary: '1 look · 1 retouched final' },
    packages: [
      { name: 'Mini Headshot Session', price: 295, editedImages: 1, looks: 1, kinds: ['Mini session', 'Single look'], summary: '1 look and 1 retouched final; online gallery delivered in 1–2 business days.' },
      { name: 'Full Headshot Session', price: 550, editedImages: 2, looks: 3, kinds: ['Multi-look'], summary: 'Up to 3 looks and 2 retouched finals; guided shoot and online gallery.' },
    ],
  },
  {
    id: 'udb-headshots', name: 'UDB Headshots', subtitle: 'Actor headshots for theatre, film & TV', monogram: 'UDB', city: 'New York', neighborhood: 'New York City',
    description: 'Collaborative actor-focused sessions with color-graded gallery downloads and retouched finals for casting.',
    specialties: ['Actor headshots', 'Personal branding'], settings: ['Studio'], checked: 'Oct 2026', source: 'https://www.udbheadshots.com/packages-pricing/', startingPrice: 525,
    featuredPackage: { name: 'Two-Look Session', price: 525, editedImages: 2, summary: '2 looks · 2 retouched finals' },
    packages: [
      { name: 'Two-Look Session', price: 525, editedImages: 2, looks: 2, kinds: ['Multi-look'], summary: 'Up to 2 hours in studio, 2 headshot looks, 2 retouched images, full color-graded gallery.' },
      { name: 'Full Session', price: 695, editedImages: 4, looks: 4, kinds: ['Multi-look'], summary: '3–4 looks, 3 hours in studio, 4 retouched images, full color-graded gallery.' },
    ],
  },
  {
    id: 'nechama-photography', name: 'Nechama Photography', subtitle: 'Business, artist & actor headshots', monogram: 'NP', city: 'Brooklyn', neighborhood: 'Brooklyn',
    description: 'Coached sessions with tailored lighting, wardrobe guidance, and high-end retouched images.',
    specialties: ['Business headshots', 'Actor headshots', 'Personal branding', 'Student headshots', 'Team headshots'], settings: ['Studio'], checked: 'Oct 2026', source: 'https://nechamaphotography.com/rates', startingPrice: 395,
    featuredPackage: { name: 'Mini Business', price: 395, editedImages: 1, summary: '40 min · 1 look · 1 retouched image' },
    packages: [
      { name: 'Mini Business Headshot', price: 395, editedImages: 1, looks: 1, kinds: ['Mini session', 'Single look'], summary: '40 min, 1 look, coaching, 1 high-end retouched image. Student discount by inquiry.' },
      { name: 'Deluxe Business Headshots', price: 795, editedImages: 3, looks: 3, kinds: ['Personal branding', 'Multi-look'], summary: 'Up to 2 hours, 3 looks, up to 3 backgrounds, wardrobe guidance, 3 retouched images.' },
      { name: 'Deluxe Actors Headshot', price: 795, editedImages: 3, looks: 3, kinds: ['Multi-look'], summary: 'Up to 2 hours, 3 looks, up to 3 backgrounds, wardrobe guidance, 3 retouched images.' },
    ],
  },
  {
    id: 'again-again-production', name: 'Anita Lashey', subtitle: 'Again Again Production · actor & creative portraits', monogram: 'AL', city: 'Brooklyn', neighborhood: 'Williamsburg',
    description: 'Natural-light, editorial headshots in Williamsburg. Published packages are all-inclusive and include full retouching.',
    specialties: ['Actor headshots', 'Personal branding'], settings: ['Studio'], checked: 'Oct 2026', source: 'https://www.againagainproduction.com/work/headshots-nyc', startingPrice: 900,
    featuredPackage: { name: 'Mini Session', price: 900, editedImages: 8, summary: '30 min · up to 2 looks · 8–10 retouched images' },
    packages: [
      { name: 'Mini Session', price: 900, editedImages: 8, looks: 2, kinds: ['Mini session', 'Multi-look'], summary: '30 min in studio, up to 2 looks, 8–10 edited and retouched photos.' },
      { name: 'Package One', price: 1200, editedImages: 15, looks: 3, kinds: ['Multi-look'], summary: '45 min in studio, unlimited looks, 15 edited and retouched photos.' },
      { name: 'Package Two', price: 1500, editedImages: 20, looks: 3, kinds: ['Multi-look'], summary: '60 min in studio, unlimited looks, 20 edited and retouched photos.' },
    ],
  },
];

// Additional NYC-area providers. The directory pages below are used for discovery;
// providers with unpublished rates are marked as quote-only rather than assigned estimates.
const discoveredProviders = [
  ['hancock-headshots','Hancock Headshots','Lisa Hancock · actor headshots','Flatbush','Brooklyn',['Actor headshots','Personal branding'],'https://www.hancockheadshots.com/faq',450,'Actor session',1,'Studio','Actor sessions start at $450; makeup is an add-on.','actor'],
  ['david-beyda','David Beyda Studio','Actor & performer headshots','Manhattan','New York',['Actor headshots','Personal branding'],'https://www.davidbeyda.com/actor-headshots/',500,'Signature actor session',2,'Studio','40-minute session, two looks, two retouched images.','actor'],
  ['cinepaul','cinepaul','Actor headshots','New York City','New York',['Actor headshots'],'https://cinepaul.com/rates/',450,'Essential',3,'Studio','60 minutes, two looks, three retouched images; student rate published.','actor'],
  ['headshots-nyc-deutsch','Headshots NYC','Brett Deutsch · headshot & brand portraits','Chelsea','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.headshotsnyc.com/information/rates-and-packages/',450,'Executive 30',1,'Studio','30-minute studio session; one retouched image.','business'],
  ['joyce-anderson','Joyce Anderson Photography','Professional headshots & acting portraits','Upper East Side','New York',['Business headshots','Actor headshots'],'https://www.modelingportfoliosnyc.com/rates/',249,'Professional headshot',1,'Studio','One retouched digital image; on-location and employee services by quote.','business'],
  ['mike-petrie-jr','Mike Petrie Jr.','Headshots & portraits','New York City','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.mikepetriejr.com/Info/Rates',575,'The Headshot',2,'Studio','Published headshot rate; student rate is also listed.','actor'],
  ['headshot-specialist','Headshot Specialist','Ray Singh · LinkedIn, corporate & teams','Midtown Manhattan','New York',['Business headshots','Personal branding','Team headshots'],'https://www.headshotspecialist.com/',299,'LinkedIn headshot',1,'Studio','Published options include a $299 LinkedIn session and $389 VIP session.','business'],
  ['ceoportrait','CEOportrait','Corporate, actor & personal branding studio','Midtown Manhattan','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.ceoportrait.com/',499,'CEO Package 1',1,'Studio','Published packages start at $499; package details on provider site.','business'],
  ['city-headshots','City Headshots','Professional headshots for individuals & teams','Midtown Manhattan','New York',['Business headshots','Actor headshots','Team headshots'],'https://www.cityheadshots.com/all-headshot-pricing.html',299,'Classic Headshot',2,'Studio','20–40 minutes, up to two outfits, two retouched photos.','business'],
  ['jw-headshots','JW Headshots','Headshots for actors & corporate professionals','SoHo','New York',['Business headshots','Actor headshots'],'https://www.jwheadshots.com/',495,'Pro Package',1,'Studio','30-minute studio session, one outfit, one retouched image.','business'],
  ['natural-studio-nyc','Natural Studio NYC','Natural-light headshots & portraits','Sunset Park','Brooklyn',['Business headshots','Actor headshots','Personal branding','Team headshots'],'https://www.naturalstudionyc.com/',375,'Mini session',2,'Studio + on-location','30 minutes, one outfit, two retouched images; location options.','branding'],
  ['david-noles','David Noles Photography','Portraits, headshots & makeup services','Sunset Park','Brooklyn',['Business headshots','Actor headshots','Personal branding'],'https://www.davidnoles.com/',null,'Ask about packages',0,'Studio','Headshot packages are available by inquiry.','actor'],
  ['curtis-cort','Curtis & Cort Photography','Actor headshots for adults and young performers','Long Island City','Queens',['Actor headshots'],'https://www.curtisandcort.com/',525,'Quick-fix',0,'Studio','Two looks; session downloads; quick turnaround is advertised.','actor'],
  ['nyh-headshots','NYH Headshots','Actor, graduation, model & ERAS portraits','Theatre District','New York',['Actor headshots','Student headshots','Medical headshots'],'https://nyheadshots.com/actor-headshots-nyc/',null,'Ask about packages',0,'Studio + on-location','Actor, model, graduation and medical-residency headshots; request current pricing.','actor'],
  ['j-demetrie','J Demetrie Photography','Headshots & portraits','Theatre District','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.jdemetriephotography.com/',499,'Quickie',0,'Studio','One-hour session, one or two looks, private gallery and high-resolution downloads.','branding'],
  ['ari-scott','Ari Scott Photography','Actor, corporate & professional headshots','New York City','New York',['Business headshots','Actor headshots','Personal branding','Team headshots'],'https://www.ariscottphotography.com/rates',290,'Corporate headshot',1,'Studio + on-location','One look, one retouched image, wardrobe consultation and test shots.','business'],
  ['gornphoto','GORNPHOTO','Lev Gorn · actor, model & corporate portraits','Midtown Manhattan','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.gornphotoheadshots.com/linkedin-headshots',425,'LinkedIn headshot',1,'Studio','One outfit, one retouched image; same-day option described by studio.','business'],
  ['portrait-madame','Portrait Madame','Alice Prenat · personal portraits & headshots','Brooklyn Heights','Brooklyn',['Business headshots','Personal branding'],'https://www.portraitmadame.com/',990,'Portrait session',20,'Studio','Directory-reported package: consultation, portrait session and selection of 20 portraits; confirm on site.','branding'],
  ['chris-macke','Chris Macke Photography','Headshots for actors & professionals','New York City','New York',['Business headshots','Actor headshots'],'https://www.mackephotography.com/',595,'Headshot session',2,'On-location','Directory-reported package includes two retouched images; student and veteran discounts noted.','actor'],
  ['david-genik','David Genik Photography','Editorial, actor & business headshots','SoHo','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.davidgenik.com/',200,'Session fee',0,'Studio + on-location','One-hour session fee; edited images are listed separately at $50 each.','actor'],
  ['rory-lewis','Rory Lewis Studio','Portraits & professional headshots','Garment District','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.rorylewis.studio/',425,'Headshot session',1,'Studio','Directory-reported 30-minute session, two looks, gallery and one retouched image; confirm rate.','business'],
  ['all-about-headshots','All About Headshots','Alissa Randall · individual, team & brand headshots','Garment District','New York',['Business headshots','Personal branding','Team headshots'],'https://www.allaboutheadshots.com/',null,'Ask about packages',0,'Studio + on-location','Individual, corporate and branding sessions; pricing by inquiry.','business'],
  ['face-and-image','Face & Image Headshots NYC','Igor Lit · corporate, branding & actor headshots','Astoria','Queens',['Business headshots','Actor headshots','Personal branding'],'https://www.faceandimage.com/',null,'Ask about packages',0,'Studio + on-location','Astoria studio; same-day session and express options are described by directory.','business'],
  ['picme-headshots','PicMe! Headshots','Asia & Lana · business and personal branding','Downtown Brooklyn','Brooklyn',['Business headshots','Personal branding','Team headshots'],'https://www.picmeheadshots.com/',null,'Ask about packages',0,'Studio + on-location','Studio and office sessions; team packages are custom quoted.','branding'],
  ['david-j-martin','David J. Martin Headshot Photography','Professional & LinkedIn portraits','Midtown Manhattan','New York',['Business headshots','Personal branding'],'https://davidjmartin.com/',null,'Ask about packages',0,'Studio','Current package pricing is available by inquiry.','business'],
  ['joe-loper','Joe Loper Photography','Headshots & professional portraits','Flatbush','Brooklyn',['Business headshots','Personal branding'],'https://joeloper.com/',null,'Ask about packages',0,'Studio + on-location','Current package pricing is available by inquiry.','portrait'],
  ['nmss','NMSS · Nick Manassi Studio','Headshots & brand photography','Upper East Side','New York',['Business headshots','Personal branding'],'https://www.nmanassi.com/',null,'Ask about packages',0,'Studio + on-location','Headshots and brand photography; current rates by inquiry.','branding'],
  ['astoria-headshots','Astoria Headshots','Business, actor & model headshots','Long Island City','Queens',['Business headshots','Actor headshots'],'https://www.astoriaheadshots.com/',null,'Ask about packages',0,'Studio','Business, actor and model sessions are listed; ask for current package prices.','actor'],
  ['sylvia-hoke','Sylvia Hoke Photography','Actor, model & business portraits','Brooklyn Heights','Brooklyn',['Business headshots','Actor headshots','Personal branding'],'https://www.sylviahokephotography.com/',null,'Ask about packages',0,'Studio + on-location','Headshots, business portraits and branding photography; pricing by inquiry.','branding'],
  ['corporate-headshots-nyc','Corporate-Headshots','Corporate, executive & team portraits','Chelsea','New York',['Business headshots','Personal branding','Team headshots'],'https://corporate-headshots.com/',null,'Ask about packages',0,'Studio + on-location','Individual, team and on-location sessions; request a quote.','team'],
  ['shine-by-o','Shine by O Portraits','Olya · expressive professional portraits','Bushwick','Brooklyn',['Business headshots','Personal branding'],'https://www.shinebyoportraits.com/',null,'Ask about packages',0,'Studio','Personalized posing and professional portrait sessions; pricing by inquiry.','portrait'],
  ['scott-rosenthal','Scott Rosenthal Photography','Professional & LinkedIn headshots','Upper East Side','New York',['Business headshots','Personal branding'],'https://scottrosenthalphotography.com/',null,'Ask about packages',0,'Studio','Professional and LinkedIn headshots; request current pricing.','business'],
  ['camera-1','Camera 1','Executive, corporate & LinkedIn headshots','Times Square','New York',['Business headshots','Team headshots'],'https://nycphoto.com/',null,'Ask about packages',0,'Studio + on-location','Times Square studio; corporate office sessions are available.','business'],
  ['david-pexton','David Pexton Photography','Actor, executive & corporate portraits','New York City','New York',['Business headshots','Actor headshots','Personal branding','Team headshots'],'https://www.davidpexton.com/actor-headshots-nyc',null,'Ask about packages',0,'Studio + on-location','Actor and corporate portrait work; package pricing by inquiry.','actor'],
  ['rod-goodman','Rod Goodman Photography','Actor, corporate & personal branding headshots','Chelsea','New York',['Business headshots','Actor headshots','Personal branding','Team headshots'],'https://www.rodgoodmanphoto.com/',null,'Ask about packages',0,'Studio + on-location','Headshots for actors, professionals and corporate teams; request current rates.','business'],
  ['turi-productions','Turi Productions','Corporate, actor & team headshots','New York City','New York',['Business headshots','Actor headshots','Team headshots'],'https://turiproductions.com/',null,'Ask about packages',0,'Studio + on-location','Corporate team and actor work; contact for session details and pricing.','team'],
  ['andrew-steinman','Andrew Steinman · Headshots and More NY','Actor, corporate & branding photography','New York City','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.headshotsandmoreny.com/',null,'Ask about packages',0,'Studio + on-location','Actor headshots, corporate portraits and branding; rates by inquiry.','actor'],
  ['lena-di','Lena Di Photography','Corporate teams & executive headshots','Financial District','New York',['Business headshots','Personal branding','Team headshots'],'https://lenadi.com/pages/nyc-corporate-headshot-photographer',200,'Team headshot · 21+ people',1,'Studio + on-location','$375/person for first four; published group rates decrease to $200/person for groups of 21 or more.','team'],
  ['joe-jenkins','Joe Jenkins Photography','Actor, corporate & LinkedIn headshots','Williamsburg','Brooklyn',['Business headshots','Actor headshots','Personal branding'],'https://www.joejenkinsphoto.com/actor-headshots-pricing',195,'LinkedIn session',1,'Studio','A short LinkedIn session is listed at $195; actor packages start at $495.','actor'],
  ['match-production','Match Production','Actor headshots · film, TV & theatre','Midtown Manhattan','New York',['Actor headshots'],'https://www.match-production.com/actor-headshots-nyc',379,'Individual Mini',2,'Studio','Current actor promo lists 30 minutes, one outfit, one backdrop and two retouched images.','actor'],
  ['melissa-hamburg','Melissa Hamburg Photography','Actor, corporate & LinkedIn headshots','New York City','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.melissahamburg.com/affordable-headshot-photographer-actors',null,'Ask about packages',0,'Studio + on-location','Actor, corporate, LinkedIn and real-estate headshots; current rate by inquiry.','business'],
  ['headshots-new-york','Headshots New York','Actor, business & outdoor headshots','New York City','New York',['Business headshots','Actor headshots'],'https://www.headshots-new-york.com/prices.htm',null,'Ask about packages',0,'Studio + on-location','Session and outdoor NYC rates are listed on the provider pricing page.','business'],
  ['steven-rosen','Steven Rosen Photography','On-location headshots & portraits','New York City','New York',['Business headshots','Personal branding'],'https://www.stevenrosenphotography.com/pricing2',null,'Ask about packages',0,'On-location','Headshot sessions are photographed on location across NYC and Brooklyn.','portrait'],
  ['alex-kaplan','Alex Kaplan Headshots','Professional, executive & team portraits','New York City','New York',['Business headshots','Personal branding','Team headshots'],'https://www.alexkaplanphoto.com/',null,'Ask about packages',0,'Studio + on-location','Directory profile describes professional, executive and team headshots; request a quote.','business'],
  ['peter-hurley','Peter Hurley Headshot Photography','Executive & actor headshots','New York City','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.peterhurley.com/',null,'Ask about packages',0,'Studio','New York headshot photographer; confirm package rates and availability directly.','business'],
  ['dorothy-shi','Dorothy Shi Photography','Corporate, actor & model headshots','Upper West Side','New York',['Business headshots','Actor headshots','Personal branding','Team headshots'],'https://www.dorothyshiphotography.com/publicsite?page=Pricing&pid=dorothyshi',null,'Ask about packages',0,'Studio + on-location','Headshot pricing page covers actors, models, business professionals and corporate teams.','business'],
  ['nyc-photographers-actors','NYC Photographers','Actor headshots & casting portraits','Garment District','New York',['Actor headshots'],'https://www.nycphotographers.com/actor-headshots-nyc',799,'Actor package 1',1,'Studio','Published actor sessions start at $799; package includes makeup and one retouched image.','actor'],
  ['james-hollywood','James Hollywood Photography','Actor headshots & personal branding','New York City','New York',['Actor headshots','Personal branding'],'https://www.jameshollywood.com/pricing',null,'Ask about packages',0,'Studio + on-location','Actor packages and lifestyle branding sessions; see provider page for current package costs.','actor'],
  ['clinton-b-photography','ClintonBPhotography','Cinematic actor headshots','New York City','New York',['Actor headshots'],'https://www.clintonbphotography.com/headshot-rates',null,'Ask about packages',0,'Studio','Actor-specific headshot sessions; contact for current pricing.','actor'],
  ['rzf-images','RZF Images','Corporate and professional headshots','New York City','New York',['Business headshots','Team headshots'],'https://www.rzfimages.com/',null,'Ask about packages',0,'Studio + on-location','Headshot and corporate listing in New York; request a current quote.','business'],
];

// Additional providers verified against their own service pages (Oct 2026).
// Keep unconfirmed rates and package details empty; links lead to the provider.
const verifiedBatch = [
  ['adriana-tomeu','Adriana Tomeu Photography','Actor headshots & portraits','New York City','New York',['Actor headshots','Personal branding'],'https://www.adrianatomeu.com/rates',385,'Essential',2,'Studio + on-location','NYC actor headshot sessions; published packages include 2–5 retouched images.','actor'],
  ['lindsay-van-norman','Lindsay Van Norman Photography','Actor, corporate & professional headshots','New York City','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.lindsayvannorman.com/sessions',null,'Ask about packages',0,'Studio + on-location','NYC actor and professional headshot sessions; current pricing by inquiry.','portrait'],
  ['coleman-photographix','Coleman Photographix','Nick Coleman · actor & corporate headshots','New York City','New York',['Business headshots','Actor headshots'],'https://www.colemanphotographix.com/actor-headshots-nyc/rates/',null,'Ask about packages',0,'Studio','NYC actor and corporate headshot sessions; see provider for current rates.','actor'],
  ['a-space-studios','A Space Studios','Actor, creative & professional headshots','Park Slope','Brooklyn',['Business headshots','Actor headshots','Personal branding'],'https://www.aspaceheadshots.com/',150,'Professional headshot',0,'Studio','Brooklyn studio; published professional and creative sessions start at $150.','business'],
  ['gabriel-awan','Gabriel Awan Studios','Headshots, portraits & video','Long Island City','Queens',['Business headshots','Actor headshots','Personal branding'],'https://gabrielawanstudios.com/contact',null,'Ask about packages',0,'Studio + on-location','Queens-based photography and video studio offering headshots for actors and professionals.','portrait'],
  ['mozian-media','Mozian Media Headshots','Actor, professional & personal-brand headshots','Astoria','Queens',['Business headshots','Actor headshots','Personal branding'],'https://mozianmedia.com/',null,'Ask about packages',0,'Studio','Astoria studio offering actor, professional and personal-brand headshots.','actor'],
  ['lindi-gordon','Lindi Gordon Photography','Actor, performer & corporate headshots','New York City','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.lindigordonphoto.com/',null,'Ask about packages',0,'Studio + on-location','NYC headshots and portraits for actors, performers and corporate professionals.','portrait'],
  ['leslie-hassler','Leslie Hassler Photography','Actor, corporate & personal-brand portraits','New York City','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.lesliehassler.com/',null,'Ask about packages',0,'Studio + on-location','NYC portrait photographer specializing in actor, personal-brand and corporate work.','branding'],
  ['ben-esner','Ben Esner Photography','Natural actor & corporate headshots','Sunset Park','Brooklyn',['Business headshots','Actor headshots','Personal branding'],'https://www.benesner.com/',null,'Ask about packages',0,'Studio + on-location','Brooklyn studio with on-location sessions throughout NYC; natural headshots for actors and corporate clients.','business'],
  ['sigmund-hanberry','Sigmund Hanberry Photography','Actor headshots & portraits','Brooklyn','Brooklyn',['Actor headshots'],'https://www.sigmundhanberryphotography.com/actor-headshots',null,'Ask about packages',0,'Studio + on-location','Actor headshots in Brooklyn and Queens; ask for current session pricing.','actor'],
  ['oliver-jaskowski','Oliver Jaskowski Studio','Actor, professional & team headshots','Brooklyn','Brooklyn',['Business headshots','Actor headshots','Team headshots'],'https://oliverjaskowski.com/headshot-photography-brooklyn-manhattan',200,'Session fee',0,'Studio + on-location','Published $200 session fee; finished images are priced separately. Team sessions also available.','business'],
  ['marc-goldberg','Marc Goldberg Photography','Professional & LinkedIn headshots','Brooklyn','Brooklyn',['Business headshots','Personal branding'],'https://www.marcgoldbergphotography.com/headshots-nyc',400,'Headshot session',1,'Studio + on-location','NYC professional headshots published from $400; includes a retouched image.','business'],
  ['barry-morgenstein','Barry Morgenstein Photography','Actor, executive, team & personal-brand portraits','Chelsea','New York',['Business headshots','Actor headshots','Personal branding','Team headshots'],'https://www.barrymorgenstein.com/',null,'Ask about packages',0,'Studio','Chelsea studio for actor, executive, team and personal-brand headshots.','portrait'],
  ['portrait-executive','Portrait Executive','Executive & corporate headshots','Midtown Manhattan','New York',['Business headshots','Team headshots'],'https://www.portrait-executive.com/',null,'Ask about packages',0,'Studio + on-location','Executive and corporate headshot service with Manhattan and Brooklyn locations.','business'],
  ['christopher-descano','Christopher Descano Photography','Business, corporate & executive headshots','New York City','New York',['Business headshots','Team headshots'],'https://headshots.nyc/pricing/',99,'Team headshot',0,'Studio + on-location','NYC corporate headshot service; published team pricing starts at $99 per employee.','team'],
  ['sovane-photography','SoVane Photography','Actor, professional & team headshots','Gramercy','New York',['Business headshots','Actor headshots','Team headshots','Personal branding'],'https://sovanephotography.com/',null,'Ask about packages',0,'Studio + on-location','Gramercy-based NYC headshot photographer offering actor, professional and team sessions.','business'],
  ['mark-reay','Mark Reay Headshots','Actor headshots','New York City','New York',['Actor headshots'],'https://markheadshots.com/',null,'Ask about packages',0,'Studio + on-location','NYC actor headshot photographer; contact for current session details.','actor'],
  ['tals-studio','Tals Studio','Actor, model & corporate headshots','Midtown Manhattan','New York',['Business headshots','Actor headshots'],'https://www.talsstudio.com/post/professional-actor-headshots-nyc-299-actor-headshot-session',299,'Actor headshot session',10,'Studio','Published actor session includes 10 retouched images, three backgrounds and outfit changes.','actor'],
  ['headshots-by-scott','Headshots by Scott','Actor & professional headshots','New York City','New York',['Business headshots','Actor headshots'],'https://headshotsbyscott.com/',null,'Ask about packages',0,'Studio + on-location','NYC studio and outdoor headshot sessions for actors and professionals.','portrait'],
  ['linkedin-headshots-nyc','LinkedIn Headshots NYC','Corporate, executive & LinkedIn portraits','Midtown Manhattan','New York',['Business headshots','Team headshots'],'https://linkedinheadshotsnyc.com/about',null,'Ask about packages',0,'Studio','Dedicated Midtown studio for LinkedIn, corporate and executive headshots.','business'],
  ['jeremy-folmer','Jeremy Folmer Photography','Actor & professional headshots','Lower East Side','New York',['Business headshots','Actor headshots'],'https://www.jeremyfolmer.com/',null,'Ask about packages',0,'Studio + on-location','NYC headshot photographer with a studio at 550 Grand Street.','actor'],
  ['ted-ely','Ted Ely Photography','Headshots & portraits','Long Island City','Queens',['Business headshots','Actor headshots'],'https://tedely.com/More/About',null,'Ask about packages',0,'Studio + on-location','Long Island City photographer offering headshot sessions; pricing by inquiry.','portrait'],
  ['photo-studio-308','Photo Studio 308','Business, actor & branding headshots','Tribeca','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.photostudio308.com/headshots/',null,'Ask about packages',0,'Studio + on-location','NYC studio and on-location headshots for business, actors, LinkedIn and branding.','business'],
  ['julianna-mcguirl','Julianna McGuirl Photography','Actor headshots & portraits','Chelsea','New York',['Actor headshots'],'https://www.juliannamcguirl.photo/about',null,'Ask about packages',0,'Studio','NYC actor headshot and portrait photographer with a Chelsea studio.','actor'],
  ['jessica-osber','Jessica Osber Photography','Actor & artist headshots','Crown Heights','Brooklyn',['Actor headshots'],'https://osberphotos.com/',null,'Ask about packages',0,'Studio','Brooklyn actor and professional headshots; check the site for current package options.','actor'],
  ['xanthe-elbrick','Xanthe Elbrick Photography','Actor headshots','New York City','New York',['Actor headshots'],'https://www.xantheelbrickphotography.com/headshots.html',null,'Ask about packages',0,'On-location','NYC actor headshot sessions with natural-light and outdoor options.','actor'],
  ['douglas-gorenstein','Douglas Gorenstein Photography','Actor headshots','New York City','New York',['Actor headshots'],'https://www.douglasgorenstein.com/',null,'Ask about packages',0,'Studio + on-location','New York actor headshot photographer; confirm current booking and package details directly.','actor'],
  ['taylor-hooper','Taylor Hooper Photography','Actor headshots & portraits','New York City','New York',['Actor headshots'],'https://www.taylorhooper.com/',null,'Ask about packages',0,'Studio + on-location','NYC actor headshots with indoor and outdoor lighting options.','actor'],
  ['michael-kushner','Michael Kushner Photography','Actor & Broadway headshots','Manhattan','New York',['Actor headshots'],'https://www.michaelkushnerphotography.com/',null,'Ask about packages',0,'Studio + on-location','NYC performer headshots with a focus on musical theatre and Broadway clients.','actor'],
  ['daniel-rader','Daniel Rader Photo','Actor headshots & portraits','New York City','New York',['Actor headshots'],'https://www.danielraderphoto.com/',null,'Ask about packages',0,'Studio + on-location','NYC actor headshot photographer listed by a Broadway-focused headshot resource.','actor'],
  ['billy-b-photography','Billy B Photography','Actor headshots','New York City','New York',['Actor headshots'],'https://www.billybphotography.com/',null,'Ask about packages',0,'Studio + on-location','NYC actor headshots; see the provider site for current pricing and availability.','actor'],
  ['benjamin-rivera','Benjamin Rivera Photography','Actor headshots & portraits','New York City','New York',['Actor headshots'],'https://www.benjaminriveraphotography.com/',null,'Ask about packages',0,'Studio + on-location','NYC actor headshot photographer listed by a Broadway-focused headshot resource.','actor'],
  ['dirty-sugar','Dirty Sugar Studios','Actor headshots','Brooklyn','Brooklyn',['Actor headshots'],'https://www.dirtysugarstudios.com/',null,'Ask about packages',0,'Studio','Brooklyn actor headshot studio; contact the provider for package details.','actor'],
  ['yellowbelly-photo','YellowBelly Photo','Actor headshots & portraits','Brooklyn','Brooklyn',['Actor headshots'],'https://www.yellowbellyphoto.com/',null,'Ask about packages',0,'Studio + on-location','Brooklyn photographer listed among NYC actor headshot providers.','actor'],
  ['michael-hull','Michael Hull Photo','Actor headshots & production photography','New York City','New York',['Actor headshots'],'https://www.michaelhullphoto.com/about',null,'Ask about packages',0,'Studio + on-location','NYC headshot and production photographer serving theatre professionals.','actor'],
  ['murphy-made','Murphy Made','Actor headshots & portraits','New York City','New York',['Actor headshots'],'https://www.murphymade.com/',null,'Ask about packages',0,'Studio + on-location','NYC actor headshot provider; confirm current services and rates on the site.','actor'],
  ['rashidah-devore','Rashidah De Vore Photography','Actor headshots & portraits','New York City','New York',['Actor headshots','Personal branding'],'https://www.rashidahdevore.com/',null,'Ask about packages',0,'Studio + on-location','NYC portrait and actor headshot photographer.','portrait'],
  ['monte-photeaux','Monte-Photeaux','Actor headshots & portraits','New York City','New York',['Actor headshots'],'https://www.montephoteaux.com/headshots',null,'Ask about packages',0,'Studio + on-location','NYC actor headshot sessions; current pricing is available from the provider.','actor'],
  ['emily-lambert','Emily Lambert Photo','Actor headshots & portraits','New York City','New York',['Actor headshots'],'https://www.emilylambertphoto.com/',null,'Ask about packages',0,'Studio + on-location','NYC actor and performer headshot photographer.','actor'],
  ['christian-webb','Christian Webb Photo','Actor & professional headshots','New York City','New York',['Business headshots','Actor headshots'],'https://www.christianwebbphoto.com/',null,'Ask about packages',0,'Studio + on-location','NYC portrait photographer offering actor headshots and professional portraits.','portrait'],
  ['michael-levy','Michael Levy Photography','Corporate, actor & event headshots','New York City','New York',['Business headshots','Actor headshots','Team headshots'],'https://www.michaellevyphoto.com/',null,'Ask about packages',0,'Studio + on-location','NYC photographer listed for corporate, event and headshot work; request current rates.','business'],
  ['john-ricard','John Ricard Photography','Corporate & executive headshots','Midtown Manhattan','New York',['Business headshots','Team headshots'],'https://www.johnricard.com/',null,'Ask about packages',0,'Studio + on-location','Midtown NYC headshot photographer for corporate and executive portraits.','business'],
  ['forrest-images','Forrest Images','Actor headshots','East Williamsburg','Brooklyn',['Actor headshots'],'https://www.forrestimages.com/acting-headshots',null,'Ask about packages',0,'Studio','NYC actor and photographer with in-studio headshot sessions in East Williamsburg.','actor'],
  ['rj-lewis','RJ Lewis Photography','Actor headshots & portraits','Brooklyn','Brooklyn',['Actor headshots'],'https://www.rjlewisphotos.com/about/',null,'Ask about packages',0,'Studio + on-location','Brooklyn-based actor headshot photographer and performance coach.','actor'],
  ['philip-kessler','Philip Kessler Photography','Actor, performer & corporate headshots','New York City','New York',['Business headshots','Actor headshots'],'https://philipkesslerphotography.com/portfolio.php',null,'Ask about packages',0,'Studio + on-location','NYC portfolio includes performer, actor and corporate headshots.','portrait'],
  ['ana-silva','Ana Silva Photography','Portraits & headshots','New York City','New York',['Business headshots','Personal branding'],'https://anasilvaphotography.com/',null,'Ask about packages',0,'Studio + on-location','NYC portrait photographer listed in a local headshot directory; contact for headshot details.','portrait'],
  ['jim-lazos','Jim Lazos Photography','Portraits & headshots','Astoria','Queens',['Business headshots','Personal branding'],'https://jimlazos.com/',null,'Ask about packages',0,'Studio + on-location','NYC portrait photographer listed in a local headshot directory.','portrait'],
  ['corey-hayes','Corey Hayes Photo','Editorial portraits & headshots','New York City','New York',['Business headshots','Personal branding'],'https://www.coreyhayesphoto.com/',null,'Ask about packages',0,'Studio + on-location','NYC editorial portrait photographer listed in a local headshot directory.','portrait'],
  ['booth-for-business','The Booth For Business','Corporate & team headshots','New York City','New York',['Business headshots','Team headshots'],'https://www.theboothforbusiness.com/',null,'Ask about packages',0,'Studio + on-location','Headshot and business photography service focused on consistent company and team portraits.','team'],
  ['ricardo-gomez','Ricardo Gomez Studios','Portraits & professional headshots','New York City','New York',['Business headshots','Personal branding'],'https://www.ricardogomezstudios.com/',null,'Ask about packages',0,'Studio + on-location','NYC-based portrait photographer offering headshots and related portrait services.','portrait'],
  ['sapphire-studios','Sapphire Studios','Portrait, fashion & headshot photography','New York City','New York',['Business headshots','Personal branding'],'https://www.sapphirestudiosinc.com/',null,'Ask about packages',0,'Studio + on-location','NYC production studio offering portrait and headshot photography.','portrait'],
  ['authentic-imagery','Authentic Imagery','Professional, brand & headshot photography','New York City','New York',['Business headshots','Personal branding'],'https://authenticimageryco.com/',null,'Ask about packages',0,'Studio + on-location','NYC photographer listing includes headshots, commercial and lifestyle photography.','branding'],
  ['executive-photos-nyc','Executive Photos NYC','Executive & corporate portraits','Midtown Manhattan','New York',['Business headshots','Team headshots'],'https://www.executivephotosnyc.com/',null,'Ask about packages',0,'Studio + on-location','Michael Benabib offers executive portraits and corporate headshot photography in NYC.','business'],
  ['executive-portraits-nyc','Executive Portraits NYC','Business & team headshots','Midtown Manhattan','New York',['Business headshots','Team headshots'],'https://executiveportraits.nyc/',null,'Ask about packages',0,'Studio + on-location','NYC business headshots and office portrait services.','team'],
  ['andres-hernandez','Andres Hernandez Photography','Portrait & professional headshots','Midtown Manhattan','New York',['Business headshots','Personal branding'],'https://andreshernandez.net/',null,'Ask about packages',0,'Studio + on-location','NYC portrait photographer; confirm headshot packages and current availability directly.','portrait'],
  ['erin-silber','Erin Silber Photography','Professional, corporate & branding headshots','Brooklyn','Brooklyn',['Business headshots','Personal branding'],'https://www.erinsilber.com/headshots',null,'Ask about packages',0,'Studio + on-location','Brooklyn-based headshot and branding photographer serving all five boroughs.','business'],
  ['todd-estrin','Todd Estrin Photography','Actor & business headshots','New York City','New York',['Business headshots','Actor headshots'],'https://www.toddestrinphotography.com/',null,'Ask about packages',0,'Studio + on-location','NYC headshot and portrait photographer specializing in actor and business sessions.','portrait'],
  ['sub-urban-photography','Sub/Urban Photography','Actor headshots & portraits','Brooklyn','Brooklyn',['Actor headshots'],'https://www.sub-urbanphotography.com/',null,'Ask about packages',0,'Studio + on-location','NYC actor headshot studio; the provider is listed by StageMilk among its NYC actor headshot photographers.','actor'],
  ['tess-steinkolk','Tess Steinkolk Photography','Lifestyle, traditional & actor headshots','New York City','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.tesssteinkolk.com/',null,'Ask about packages',0,'Studio + on-location','NYC lifestyle and traditional headshot photographer, serving clients in studio and on location.','portrait'],
  ['james-maher','James Maher Photography','Corporate headshots & executive portraits','New York City','New York',['Business headshots','Team headshots'],'https://jamesmaherphotography.com/business-corporate-portraits/',null,'Ask about packages',0,'On-location','NYC corporate portrait photographer offering executive headshots and on-location company headshot days.','team'],
  ['david-dupuy-studios','David DuPuy Studios','Corporate, executive & team headshots','NoMad','New York',['Business headshots','Team headshots'],'https://daviddupuystudios.com/pages/corporate-headshots',null,'Ask about packages',0,'Studio + on-location','NYC studio and on-location professional headshots for individuals and teams.','team'],
  ['gittings-photography','Gittings Photography','Executive, professional & team headshots','New York City','New York',['Business headshots','Team headshots'],'https://gittingsglobal.com/our-locations/',null,'Ask about packages',0,'Studio + on-location','Corporate headshot and executive portrait service with a New York location.','team'],
  ['daniel-daleon','Daniel Daleon Studio','Actor & model headshots','New York City','New York',['Actor headshots'],'https://www.danieldaleonstudio.com/Actor-headshots/',null,'Ask about packages',0,'Studio + on-location','Actor and model headshot sessions offered in NYC and Los Angeles.','actor'],
  ['matt-stokes','Matt Stokes Photography','Corporate headshots & business portraits','New York City','New York',['Business headshots','Team headshots'],'https://www.mattstokesphotography.com/corporateheadshots/',null,'Ask about packages',0,'Studio + on-location','NYC corporate headshot photography for professionals and teams.','business'],
  ['nile-scott-studios','Nile Scott Studios','Actor headshots & creative portraits','Industry City','Brooklyn',['Actor headshots','Personal branding'],'https://nilescottstudios.com/portraits',null,'Ask about packages',0,'Studio','Brooklyn studio for actor headshots and collaborative portraits; contact for current session pricing.','actor'],
  ['sam-khan-sk-headshots','SK Headshots · Sam Khan','Actor, beauty & professional headshots','Chelsea','New York',['Actor headshots','Business headshots','Personal branding'],'https://www.skheadshots.com/',null,'Ask about packages',0,'Studio','New York City headshot photographer with dedicated headshot and rates pages.','portrait'],
  ['jeffrey-mosier','Jeffrey Mosier Photography','Actor headshots & portraits','Park Slope','Brooklyn',['Actor headshots'],'https://www.jeffreymosierphotography.com/',null,'Ask about packages',0,'Studio','Brooklyn headshot photographer; ask the studio for current packages and rates.','actor'],
  ['evan-guttman','EvanWasHere Photography','Headshots, editorial & commercial portraits','New York City','New York',['Business headshots','Personal branding'],'https://evanwashere.com/',null,'Ask about packages',0,'Studio + on-location','NYC photographer with a dedicated headshot portfolio and editorial, commercial and portrait services.','business'],
  ['wdy-photography','WDY Photography','Actor, corporate & lifestyle headshots','New York City','New York',['Business headshots','Actor headshots','Personal branding'],'https://wdyphotography.com/',null,'Ask about packages',0,'Studio + on-location','New York area photographer offering actor and corporate headshots, portraits and lifestyle photography.','portrait'],
  ['scott-wynn-photography','Scott Wynn Photography','Business & executive headshots','New York City','New York',['Business headshots','Personal branding'],'https://scottwynn.com/',null,'Ask about packages',0,'Studio + on-location','NYC business headshot photographer; contact the provider for current package options.','business'],
  ['shearer-portraits','Shearer Portraits','Business headshots & portraits','New York City','New York',['Business headshots','Personal branding'],'https://shearerportraits.com/',null,'Ask about packages',0,'Studio + on-location','NYC portrait studio listed for business headshots and professional portraits; request current details.','business'],
  ['mj3eyes','MJ3Eyes','Executive, founder, performer & creative headshots','New York City','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.mj3eyes.com/headshot-sessions-and-services',null,'Ask about packages',0,'Studio + on-location','Strategically directed headshot sessions for executives, founders, performers and creative leaders in New York City.','portrait'],
  ['light-committee','The Light Committee','Actor, Broadway & professional headshots','Flatiron','New York',['Actor headshots','Business headshots'],'https://thelightcommittee.com/services/actor-headshots-nyc/',165,'Actor headshot session',0,'Studio','Flatiron studio with actor headshot sessions; published NYC price range starts at $165.','actor'],
  ['nyphotony-rich-storm','NYPhotoNY · Rich Storm Photography','Corporate, actor & professional headshots','Flushing','Queens',['Business headshots','Actor headshots','Team headshots'],'https://nyphotony.com/headshots-in-flushing-queens/',null,'Ask about packages',0,'Studio + on-location','Queens-based photographer with a Flushing studio and on-location corporate headshot setup.','business'],
  ['fuentes-studio','Fuentes Studio','Executive, founder & professional headshots','New York City','New York',['Business headshots','Team headshots','Personal branding'],'https://www.fuentesstudio.com/portfolio',null,'Ask about packages',0,'Studio + on-location','NYC portrait portfolio features dedicated executive, professional and team headshot work.','business'],
  ['blue-skys-studio-ny','Blue Sky’s Studio NY','Professional headshots & corporate branding','New York City','New York',['Business headshots','Team headshots','Personal branding'],'https://blueskysstudionewyork.squarespace.com/headshotportfolio',null,'Ask about packages',0,'Studio + on-location','New York headshot and corporate branding portfolio with studio and personal-brand work.','branding'],
  ['bryce-ramos','Bryce Ramos Photography','Corporate & professional headshots','Clinton Hill','Brooklyn',['Business headshots','Personal branding'],'https://www.bryceramos.com/new-york-professional-headshots',null,'Ask about packages',0,'Studio','Headshot sessions in a Clinton Hill artist loft; packages include retouched image options.','business'],
  ['csg-studios-nyc','CSG Studios NYC','Professional, executive & actor headshots','East Elmhurst','Queens',['Business headshots','Actor headshots','Team headshots'],'https://csgstudiosnyc.com/professional-headshots-and-portraits/',null,'Ask about packages',0,'Studio + on-location','Queens portrait studio offering professional, executive, corporate and actor headshots.','business'],
  ['lisa-miller-photography','Lisa Miller Photography','Headshots, personal branding & portraits','Brooklyn','Brooklyn',['Business headshots','Personal branding'],'https://lmillerphotography.com/',null,'Ask about packages',0,'Studio + on-location','Brooklyn and NYC photographer with a dedicated headshot and personal-brand service.','branding'],
  ['alex-drew-photography','Alexa Drew Photography','Professional & corporate headshots','New York City','New York',['Business headshots','Team headshots'],'https://www.alexadrewphotography.com/headshots_landing',null,'Ask about packages',0,'On-location','NYC-based photographer brings a corporate headshot setup to homes and offices across the metro area.','business'],
  ['maryanne-teng-hogarth','Maryanne Teng Hogarth Photography','Portraits, headshots & personal branding','Summit','New Jersey',['Business headshots','Personal branding'],'https://www.maryannetenghogarth.com/portrait-gallery',null,'Ask about packages',0,'Studio + on-location','Summit, New Jersey portrait photographer offering headshots and personal-brand portraits to clients across the New York metro area.','portrait'],
  ['patricia-teijeiro','Patricia Teijeiro Photography','Studio headshots & portraits','Brooklyn','Brooklyn',['Business headshots','Personal branding'],'https://www.patriciateijeiro.com/seasonal-studio-headshot-portrait-session',null,'Ask about packages',0,'Studio','Brooklyn studio offers guided headshot and portrait sessions.','portrait'],
  ['leilani-carr','Leilani Carr Photography','Actor, performer & creative headshots','Brooklyn','Brooklyn',['Actor headshots','Personal branding'],'https://www.leilanicarr.com/photography',null,'Ask about packages',0,'Studio + on-location','Brooklyn photographer specializing in portraits for performers; client testimonials specifically mention headshot sessions.','actor'],
  ['4the1-image','4the1 IMAGE · Vicky Benitez','Professional headshots & personal branding','Woodside','Queens',['Business headshots','Personal branding'],'https://4the1image.com/book-now/',250,'Headshot session',0,'Studio + on-location','Queens studio serving professionals across NY, NJ and CT; session fee is published separately from selected retouched images.','business'],
  ['sweet-sol-photo','Sweet Sol Photo','Professional headshots, branding & team portraits','Queens','Queens',['Business headshots','Team headshots','Personal branding'],'https://www.sweetsolphoto.com/',null,'Ask about packages',0,'Studio + on-location','Queens-based headshot and branding photographer offering on-site team and corporate photography across NYC.','branding'],
  ['nyree-c-photography','NyreeCPhotography','Portrait, branding & headshot photography','Queens','Queens',['Business headshots','Personal branding'],'https://nyreecphotography.pixieset.com/?t=headshots',null,'Ask about packages',0,'Studio + on-location','Queens-based photographer serving NYC, Long Island and New Jersey; portfolio includes headshots and branding.','portrait'],
  ['susan-stripling','Susan Stripling Photography','Actor, corporate & personal-brand headshots','New York City','New York',['Business headshots','Actor headshots','Personal branding'],'https://susanstripling.com/headshots',null,'Ask about packages',0,'Studio + on-location','NYC photographer with an extensive official headshot portfolio across actor, corporate and personal-brand categories.','portrait'],
  ['emily-farthing-art','Emily Farthing Art','Actor headshots & portfolio portraits','New York City','New York',['Actor headshots','Personal branding'],'https://www.emilyfarthingart.com/portfolio-development',444,'Actor headshot session',12,'Studio + on-location','Published actor headshot package is $444 and includes a one-hour session and 12 edited images.','actor'],
  ['mark-diconzo-kmdeco','Mark DiConzo · KMDECO Creative Solutions','Actor & professional headshots','New York City','New York',['Actor headshots','Business headshots'],'https://www.bwayheadshots.com/mark-diconzo-photography',600,'The Callback',2,'Studio','Open Jar Studios partner with NYC studio sessions; packages start at $600 and include retouched images.','actor'],
  ['eclipse-headshots','Eclipse Headshots','Executive & corporate team headshots','Midtown Manhattan','New York',['Business headshots','Team headshots'],'https://www.eclipseheadshots.com/',null,'Ask about packages',0,'Studio + on-location','Corporate headshot provider serving NYC and New Jersey with a Midtown Manhattan studio.','team'],
  ['james-saverio-photo','James Saverio Photo','Professional headshots & portraits','New York City','New York',['Business headshots','Personal branding'],'https://www.jamessaveriophoto.com/',null,'Ask about packages',0,'Studio + on-location','NYC-area photographer offering professional headshots alongside sports and portrait sessions.','portrait'],
  ['prince-printz-nyc','Prince Printz of NYC','Professional headshots & portraits','Queens','Queens',['Business headshots','Personal branding'],'https://www.princeprintznyc.com/',null,'Ask about packages',0,'Studio + on-location','NYC portrait photographer with a dedicated headshot service and public portfolio.','business'],
  ['headshots-long-island','Headshots on Long Island','Corporate, actor & professional headshots','Glen Cove','Long Island',['Business headshots','Actor headshots','Team headshots'],'https://www.headshotsonlongisland.com/',null,'Ask about packages',0,'Studio + on-location','Established Long Island headshot studio with professional and actor services; contact for current package rates.','business'],
  ['modern-headshots-long-island','Modern Headshots Long Island','Corporate, actor & model headshots','Patchogue','Long Island',['Business headshots','Actor headshots','Personal branding'],'https://www.modernheadshotslongisland.com/',null,'Ask about packages',0,'Studio + on-location','Long Island studio offering business, team, actor and model headshots, with NYC-area on-location service.','portrait'],
  ['len-marks-photography','Len Marks Photography','Business, actor & team headshots','Huntington','Long Island',['Business headshots','Actor headshots','Team headshots'],'https://lenmarksphoto.com/long-island-headshots',295,'Business headshot',0,'Studio + on-location','Huntington studio; published individual business headshots start at $295 and actor sessions at $450.','business'],
  ['poppy-studio','Poppy Studio','Professional & actor headshots','Irvington','Westchester',['Business headshots','Actor headshots'],'https://poppystudio.com/headshot-photography/',null,'Ask about packages',0,'Studio + on-location','Westchester headshot photographer serving business professionals, actors, authors and business owners.','portrait'],
  ['suzanne-claire-studios','Suzanne Claire Studios','Corporate, actor & LinkedIn headshots','Port Chester','Westchester',['Business headshots','Actor headshots'],'https://www.suzanneclairephotography.com/headshots',null,'Ask about packages',0,'Studio + on-location','Westchester and Connecticut studio for corporate, actor and professional headshots.','business'],
  ['kyle-watkins-photography','Kyle Watkins Photography','Actor, theatre, corporate & LinkedIn headshots','Hoboken','New Jersey',['Business headshots','Actor headshots','Personal branding'],'https://www.kylewatkinsphotography.com/',null,'Ask about packages',0,'Studio + on-location','Hoboken-based photographer serving NYC-area performers and professionals.','actor'],
  ['marie-papp-photography','Marie Papp Photography','Executive, actor, team & branding headshots','Hoboken','New Jersey',['Business headshots','Actor headshots','Team headshots','Personal branding'],'https://www.mariepapp.com/',null,'Ask about packages',0,'Studio + on-location','Headshot and branding photographer serving Hoboken, Jersey City, Manhattan and NYC.','business'],
  ['rex-lott-photography','Rex Lott Photography','Actor headshots & portraits','Brooklyn','Brooklyn',['Actor headshots','Personal branding'],'https://www.rexlott.com/rates',null,'Ask about packages',0,'Studio','Brooklyn studio specializing in actor headshots; package and add-on retouching details are published on the provider site.','actor'],
  ['jrl-branding-studio','JRL Branding Studio','Corporate headshots & commercial branding','Flatiron','New York',['Business headshots','Team headshots','Personal branding'],'https://www.jrlbrandingstudio.com/',null,'Ask about packages',0,'Studio + on-location','NYC commercial studio specializing in corporate headshots and on-site team photography.','team'],
  ['erin-fortin-photography','Erin Fortin Photography','Professional, team & personal-brand headshots','SoHo','New York',['Business headshots','Team headshots','Personal branding'],'https://erinfortinphotography.com/nyc-headshots',null,'Ask about packages',0,'Studio + on-location','Manhattan headshot photographer offering individual and team sessions in NYC.','branding'],
  ['amanda-gentile-photography','Amanda Gentile Photography','Executive, corporate & editorial headshots','New York City','New York',['Business headshots','Team headshots','Personal branding'],'https://www.amandagentilephotography.com/',null,'Ask about packages',0,'On-location','NYC corporate and editorial photographer offering executive and team headshots across NYC and Westchester.','business'],
  ['leila-leon-headshots','Leila + Leon Headshots','Creative, corporate & team headshots','New York City','New York',['Business headshots','Team headshots','Personal branding'],'https://llheadshots.com/',null,'Ask about packages',0,'Studio + on-location','NYC photography and art-direction team for creative portraits, corporate teams and professional branding.','branding'],
  ['signed-nyc','SIGNED | New York','Actor, artist, corporate & team headshots','Harlem','New York',['Business headshots','Actor headshots','Team headshots','Personal branding'],'https://www.signed.nyc/faq',null,'Ask about packages',0,'Studio + on-location','NYC headshot and portrait company serving actors, artists, startups, teams and executives at Manhattan and Brooklyn studios.','portrait'],
  ['solar-nyc','Solar NYC Headshots & Reels','Actor headshots & demo reels','Midtown Manhattan','New York',['Actor headshots','Personal branding'],'https://www.solarnyc.com/actor-headshots',null,'Ask about packages',0,'Studio','NYC studio offers actor headshot photography and reels at its Midtown location.','actor'],
  ['headshot-haus-nyc','Headshot Haus NYC','Actor, executive, creative & team headshots','Midtown Manhattan','New York',['Business headshots','Actor headshots','Team headshots'],'https://headshothausnyc.com/',400,'Core Look',2,'Studio + on-location','Midtown studio offers a $400 quick-update session with up to two retouched images.','business'],
  ['richard-rosario','Richard Rosario Photography','Actor, corporate & personal-brand headshots','Throggs Neck','Bronx',['Business headshots','Actor headshots','Personal branding'],'https://headshots.richardrosario.com/',100,'Headshot package',0,'Studio + on-location','Bronx portrait studio offering actor, corporate and personal-brand headshots; published packages begin at $100.','portrait'],
  ['green-otter','Green Otter | Photo & Design','Creative headshots & portraits','New York City','New York',['Business headshots','Actor headshots','Personal branding'],'https://www.greenotterdesign.com/headshots',null,'Ask about packages',0,'Studio','NYC-based artist with a dedicated headshot portfolio; contact the photographer for current package pricing.','portrait'],
  ['hello-headshots-brooklyn','Hello Headshots','Actor, executive & professional headshots','Greenpoint','Brooklyn',['Business headshots','Actor headshots','Personal branding'],'https://www.helloheadshots.co/pricing',595,'Full session',5,'Studio + on-location','Brooklyn studio offers a 90-minute session with multiple looks and five retouched images for $595.','portrait'],
  ['robert-red-photo','RobertRedPhoto','Affordable actor headshots','New York City','New York',['Actor headshots'],'https://www.robertquiles.com/services-4',175,'NYC popup package',4,'Studio + on-location','Photographer offers NYC popup and drop-in actor headshot sessions; published popup package is $175.','actor'],
  ['imagesfoto','IMAGESFOTO Photo Studio','Headshots & portrait photography','Inwood','New York',['Business headshots','Actor headshots'],'https://imagesfoto.com/',null,'Ask about packages',0,'Studio','Uptown Manhattan studio offers a dedicated headshot service alongside portrait photography.','portrait'],
  ['b-serafin-photography','B Serafin Photography','Headshots & portraits','Bay Ridge','Brooklyn',['Business headshots','Actor headshots','Personal branding'],'https://www.bserafinphotography.com/portfolio-collections/headshots/headshots',null,'Ask about packages',0,'Studio + on-location','Brooklyn-based photographer with a dedicated headshot portfolio and studio sessions.','portrait'],
  ['newyork-headshots-brian-keith','New York Headshots · Brian Keith','Corporate, actor & personal-brand headshots','Midtown Manhattan','New York',['Business headshots','Actor headshots','Team headshots','Personal branding'],'https://newyorkheadshots.com/',null,'Ask about packages',0,'Studio + on-location','Midtown studio for business, actor, model, LinkedIn and team headshots; published packages start under $400.','business'],
  ['ryan-arnell-photography','Ryan Arnell Photography','Actor headshots & portraits','New York City','New York',['Actor headshots','Personal branding'],'https://www.ryanarnell.net/',null,'Ask about packages',0,'Studio','NYC photographer focused on natural, casting-ready actor headshots.','actor'],
  ['priyanca-rao','Priyanca Rao Photography','Professional headshots & personal branding','Midtown Manhattan','New York',['Business headshots','Personal branding'],'https://priyanca.com/mini-sessions/',650,'Studio mini session',2,'Studio','NYC studio mini session publishes a $650 price, including hair and makeup, multiple outfits and two retouched images.','branding'],
  ['headshots-long-island-rob-martin','Headshots Long Island · Rob Martin','Business, actor & personal-brand headshots','Garden City','Long Island',['Business headshots','Actor headshots','Personal branding','Team headshots'],'https://www.headshotslongisland.com/home',null,'Ask about packages',0,'Studio + on-location','Long Island specialist with studios in Garden City and Smithtown and on-location team sessions.','business'],
  ['the-bevard-studio','The BeVard Studio','Professional, actor & corporate headshots','Farmingdale','Long Island',['Business headshots','Actor headshots','Team headshots','Personal branding'],'https://www.thebevardstudio.com/headshots-long-island/',490,'Headshot session',0,'Studio + on-location','Farmingdale studio serving professionals, actors and corporate teams across Nassau and Suffolk; headshots start at $490.','business'],
  ['chris-lobello-productions','Chris LoBello Productions','Professional & team headshots','Long Island','Long Island',['Business headshots','Team headshots','Personal branding'],'https://www.chrislobelloproductions.com/professional-headshots-long-island',250,'Professional headshot session',3,'Studio + on-location','Long Island and NYC headshot provider; published $250 session includes 30 minutes and three retouched images.','business'],
  ['judah-shepherd','Judah Art Shepherd Photography','Business, actor & team headshots','Elmont','Long Island',['Business headshots','Actor headshots','Team headshots'],'https://www.judahshepherd.com/',null,'Ask about packages',0,'Studio + on-location','Nassau County photographer with dedicated headshot services for business professionals, actors and corporate groups.','portrait'],
  ['ljo-studios','LJO Studios','Professional, model & actor headshots','Hauppauge','Long Island',['Business headshots','Actor headshots','Personal branding'],'https://ljostudios.com/model-portfolio-long-island/',null,'Ask about packages',0,'Studio + on-location','Long Island studio offers professional headshots and branding for models, actors, professionals and creatives.','portrait'],
  ['camelot-headshots','Camelot Headshots','Professional & personal-brand headshots','Long Island','Long Island',['Business headshots','Personal branding','Team headshots'],'https://headshots.camelotstudios.com/',null,'Ask about packages',0,'Studio + on-location','Camelot Photography Studios provides professional, corporate and personal-brand headshots across Long Island and the greater New York region.','business'],
  ['peter-oberc','Peter Oberc Photography & Film','Headshots, corporate portraits & personal branding','Westchester County','Westchester',['Business headshots','Team headshots','Personal branding'],'https://peteroberc.com/',null,'Ask about packages',0,'Studio + on-location','Westchester photographer with dedicated headshot, executive portrait and personal-brand services.','business'],
  ['lee-seidenberg-photography','Lee Seidenberg Photography','Executive, corporate & team headshots','Maplewood','New Jersey',['Business headshots','Team headshots','Personal branding'],'https://www.leeseidenbergphotography.com/',null,'Ask about packages',0,'Studio + on-location','Maplewood-based corporate headshot photographer serving NYC, New Jersey and company teams.','team'],
  ['headshot-hub-nj','Headshot Hub','Corporate, actor & professional headshots','New Jersey','New Jersey',['Business headshots','Actor headshots','Team headshots'],'https://headshothub.net/',null,'Ask about packages',0,'Studio + on-location','Headshot and portrait photography team serving New York and New Jersey since 2000.','business'],
  ['n-lalor-photography','N. Lalor Photography','Business, executive & team headshots','Westport','Connecticut',['Business headshots','Team headshots'],'https://www.nlalorphotography.com/',null,'Ask about packages',0,'Studio + on-location','Westport studio and on-location headshots for Fairfield County and Westchester professionals.','team'],
  ['face-forward-headshots-ct','Face Forward Headshots','Executive, professional & team headshots','Greenwich','Connecticut',['Business headshots','Team headshots'],'https://www.faceforwardheadshots.com/',null,'Ask about packages',0,'Studio + on-location','Dedicated Connecticut headshot photographer serving Fairfield County and New York suburbs, including Westchester.','business'],
  ['stamford-headshots','Stamford Headshots · Jacob Novoa','Professional & corporate headshots','Stamford','Connecticut',['Business headshots','Team headshots'],'https://stamfordheadshots.com/',395,'Studio headshot session',2,'Studio + on-location','Stamford studio lists a $395 session with two retouched photos, multiple outfits and next-day delivery; also serves Manhattan.','business'],
  ['callalily-studios','Callalily Studios','Studio, on-location & branding headshots','Stamford','Connecticut',['Business headshots','Personal branding','Team headshots'],'https://callalilystudios.com/headshots/',null,'Ask about packages',0,'Studio + on-location','Stamford photography studio offering in-studio, on-location, corporate and personal-brand headshots.','business'],
  ['beth-madison-headshots','Beth Madison Headshots','Professional, portrait & corporate team headshots','Stamford','Connecticut',['Business headshots','Team headshots','Personal branding'],'https://www.bethmadisonheadshots.com/headshots-and-portraits',null,'Ask about packages',0,'Studio + on-location','Stamford headshot photographer with individual, portrait and on-site corporate team galleries.','portrait'],
  ['janet-joyner-photography','Janet Joyner Photography','Professional, executive & actor headshots','Teaneck','New Jersey',['Business headshots','Actor headshots','Team headshots'],'https://www.janetjoyner.com/headshots.html',null,'Ask about packages',0,'Studio + on-location','Teaneck photographer serving Bergen County with individual, executive, actor and on-location team sessions.','business'],
  ['antonio-martez-photography','Antonio Martez Photography','Executive, corporate & branding headshots','Jersey City','New Jersey',['Business headshots','Team headshots','Personal branding'],'https://magnumopusjc.com/',null,'Ask about packages',0,'Studio + on-location','Jersey City photographer and studio co-founder offering executive, corporate and branding portrait services.','business'],
  ['robert-essel-photography','Robert Essel Photography','Corporate, executive & team headshots','Stamford','Connecticut',['Business headshots','Team headshots'],'https://robertessel.com/stamford-connecticut/',null,'Ask about packages',0,'On-location','Commercial photographer providing corporate portraits and headshots to Stamford and tri-state companies.','team'],
  ['jaime-glez-photography','Jaime Glez Photography','Professional headshots & portraits','New York City','New York',['Business headshots','Personal branding'],'https://www.jaimeglez.com/headshot-photographer-new-york/',null,'Ask about packages',0,'Studio + on-location','NYC headshot photographer offering portable lighting and backdrops for professional sessions.','business'],
  ['mike-fallon-photos','Mike Fallon Photography','Business, actor & professional headshots','Newburgh','Hudson Valley',['Business headshots','Actor headshots','Personal branding'],'https://www.mikefallonphotos.com/',null,'Ask about packages',0,'Studio + on-location','Newburgh studio for LinkedIn, corporate, actor, residency, speaker and personal-brand headshots.','portrait'],
  ['zoot-shoot-photographers','Zoot Shoot Photographers','Business headshots & personal branding','East Northport','Long Island',['Business headshots','Team headshots','Personal branding'],'https://www.headshotsbyzootshoot.com/branding-lifestyle/',null,'Ask about packages',0,'Studio + on-location','Long Island headshot and personal-brand photographer serving NYC, Westchester, Nassau and Suffolk.','branding'],
  ['hudson-valley-portraits','Hudson Valley Portraits','Corporate headshots & executive portraits','Accord','Hudson Valley',['Business headshots','Team headshots','Personal branding'],'https://www.hvportraits.com/',null,'Ask about packages',0,'Studio + on-location','Commercial portrait studio offering corporate headshots and team sessions, with a Brooklyn studio and Hudson Valley coverage.','team'],
  ['erin-borzellino-photography','Erin Borzellino Photography','Professional headshots & brand portraits','Rye','Westchester',['Business headshots','Personal branding'],'https://erinborzellino.com/ABOUT-ERIN/1/',null,'Ask about packages',0,'Studio + on-location','Westchester portrait photographer offering headshots and creative branding sessions from a Rye studio or on location.','branding'],
  ['chris-appoldt-photography','Christopher Appoldt Photography','Business, actor & corporate headshots','Long Island','Long Island',['Business headshots','Actor headshots','Team headshots'],'https://www.christopherappoldt.com/',null,'Ask about packages',0,'Studio + on-location','Commercial and portrait photographer offering business and actor headshots across Long Island and NYC.','business'],
  ['christina-kramer-portrait','Christina Kramer Portrait','Professional headshots & personal branding','Long Beach','Long Island',['Business headshots','Personal branding'],'https://ctkphotos.com/headshots-personal-branding/',400,'Professional headshots',3,'Studio + on-location','Long Beach studio publishes a $400 session with three selected edited images; location and hair-and-makeup options also available.','branding'],
  ['edin-studios-nyc','Edin Studios · NYC','Corporate, executive & team headshots','New York City','New York',['Business headshots','Team headshots'],'https://edinstudios.com/new-york-city-corporate-headshots/',199,'Individual headshot session',0,'Studio + on-location','Dedicated NYC corporate headshot service with studio and on-site team sessions; published FAQ lists individual sessions from $199.','team'],
  ['headshots-nj-ny','Headshots NJ & NY','Business, actor & team headshots','New Jersey','New Jersey',['Business headshots','Actor headshots','Team headshots'],'https://www.nj-headshots.com/',1500,'On-site headshot session',4,'On-location','NYC and New Jersey headshot team offers business, actor and team sessions; published on-site rates start at $1,500.','team'],
  ['nev-photography','Nev Photography','Executive, team & brand headshots','New Jersey','New Jersey',['Business headshots','Team headshots','Personal branding'],'https://www.nevphotography.com/',null,'Ask about packages',0,'On-location','New Jersey photographer offering executive and team headshots, brand imagery and office sessions for NYC-area companies.','team'],
  ['headshots-nyc-nj','Headshots NYC NJ','Business, executive & actor headshots','Union City','New Jersey',['Business headshots','Actor headshots','Team headshots'],'https://headshotsnycnj.com/pricing/',200,'Light package',1,'Studio + on-location','Union City photographer offers corporate, executive and actor headshots; published individual light package is $200 for 30 minutes and one retouched photo.','business'],
];

const packageFor = (price, name, imageCount, summary, tags) => ({
  name,
  price,
  editedImages: imageCount,
  looks: 1,
  kinds: [...new Set([
    ...(tags.includes('Personal branding') && /brand|personal/i.test(`${name} ${summary}`) ? ['Personal branding'] : []),
    ...(tags.includes('Team headshots') && /team|group/i.test(`${name} ${summary}`) ? ['Team headshots'] : []),
    ...(/mini|quickie|quick-fix|just the basics|linkedin/i.test(name) ? ['Mini session'] : []),
    ...(/one look|one outfit|single look/i.test(summary) ? ['Single look'] : []),
    ...(/two looks|three looks|four looks|five looks|unlimited looks|multiple looks|\d+ looks/i.test(summary) ? ['Multi-look'] : []),
  ])],
  summary,
});

const mappedProviders = [...discoveredProviders, ...verifiedBatch].map(([id, name, subtitle, neighborhood, city, specialties, source, price, packageName, editedImages, setting, description, visual]) => {
  const pkg = packageFor(price, packageName, editedImages, description, specialties);
  return {
    id, name, subtitle, neighborhood, city, specialties, source, checked: 'Oct 2026', description, visual,
    settings: setting.split(' + '), startingPrice: price, featuredPackage: pkg, packages: [pkg],
  };
}).map(photographer => {
  const verifiedAt = '2026-11-07';
  const pricingVerifiedAt = ['mozian-media', 'emily-farthing-art'].includes(photographer.id) ? '2026-12-09'
    : ['picme-headshots', 'xanthe-elbrick'].includes(photographer.id)
    ? '2026-11-08'
    : '2026-11-07';
  const researchedPricing = {
    'david-pexton': {
      price: 595, sourceUrl: 'https://www.davidpexton.com/actor-headshots-nyc', pricingModel: 'per session',
      description: 'Actor session at Redline Studios; includes two retouched finals, with additional selections $50 each.',
      packages: [{ name: 'The Signature Session', price: 595, editedImages: 2, includesRetouched: true, kinds: ['Actor headshots'], summary: 'Up to 3 hours, unlimited wardrobe changes, a free 30-minute pre-shoot call, and 2 retouched finals; additional selections $50 each.' }],
    },
    'steven-rosen': {
      price: 200, sourceUrl: 'https://www.stevenrosenphotography.com/pricing2', pricingModel: 'per session',
      description: 'Published on-location headshot options include a 30-minute LinkedIn session and one-hour actor and corporate sessions.',
      packages: [
        { name: 'LinkedIn Headshots', price: 200, editedImages: 2, includesRetouched: true, kinds: ['Business headshots'], summary: '30-minute outdoor session with 2 retouched files; additional files $50 each.' },
        { name: 'Actor Headshots', price: 400, editedImages: 3, includesRetouched: true, kinds: ['Actor headshots'], summary: 'One-hour indoor or outdoor session with 3 retouched files; additional files $50 each.' },
        { name: 'Corporate Headshots', price: 400, editedImages: 3, includesRetouched: true, kinds: ['Business headshots'], summary: 'One-hour session with 3 retouched files; additional files $50 each.' },
        { name: 'Actor Headshots · Two Hours', price: 600, editedImages: 6, includesRetouched: true, kinds: ['Actor headshots', 'Multi-look'], summary: 'Two-hour session with indoor and outdoor looks and 6 retouched files.' },
      ],
    },
    'nyh-headshots': {
      price: 350, sourceUrl: 'https://nyheadshots.com/actor-headshots-nyc/', pricingModel: 'per session',
      description: 'Published NYC actor-headshot packages begin with ActorBasic; the site says it provides minimal to no retouching.',
      packages: [
        { name: 'ActorBasic', price: 350, editedImages: null, includesRetouched: false, kinds: ['Actor headshots'], summary: 'Up to 60 minutes, 2 looks, over 150 high-resolution images, and same-day delivery. Minimal to no retouching.' },
        { name: 'ActorPro', price: 550, editedImages: null, includesRetouched: false, kinds: ['Actor headshots', 'Multi-look'], summary: 'Up to 90 minutes, up to 4 looks, over 250 high-resolution images, and same-day delivery. Minimal to no retouching.' },
        { name: 'ActorMax', price: 750, editedImages: null, includesRetouched: false, kinds: ['Actor headshots', 'Multi-look'], summary: 'Up to 3 hours, up to 8 looks, over 600 high-resolution images, and same-day delivery. Minimal to no retouching.' },
      ],
    },
    'coleman-photographix': {
      price: 275, sourceUrl: 'https://www.colemanphotographix.com/actor-headshots-nyc/rates/', pricingModel: 'per session',
      description: 'Published actor sessions start with an emergency audition/meeting package; the main Half session is identified as the most popular.',
      packages: [
        { name: 'Emergency', price: 275, editedImages: 1, includesRetouched: true, kinds: ['Actor headshots'], summary: 'One look, one hi-res retouched image available next day, and the full session in hi-res; for an urgent audition or meeting.' },
        { name: 'Basic', price: 350, editedImages: 1, includesRetouched: true, kinds: ['Actor headshots'], summary: 'One hour, 1–2 looks, one hi-res retouched image, and the full session in hi-res.' },
        { name: 'Half', price: 475, editedImages: 3, includesRetouched: true, kinds: ['Actor headshots'], summary: 'Two hours, 3 looks, 3 hi-res retouched images, and the full session in hi-res; described as the most popular session.' },
        { name: 'Full', price: 695, editedImages: 4, includesRetouched: true, kinds: ['Actor headshots'], summary: 'Three hours, unlimited looks, 4 hi-res retouched images, and the full session in hi-res.' },
        { name: 'Advanced', price: 875, editedImages: 6, includesRetouched: true, kinds: ['Actor headshots', 'Personal branding'], summary: 'Four hours, unlimited looks, multiple locations, 3 hi-res retouched headshots, 3 retouched celebrity-style portraits, and the full session in hi-res.' },
      ],
    },
    'headshots-by-scott': {
      price: 99, sourceUrl: 'https://headshotsbyscott.com/packages/', pricingModel: 'per session',
      description: 'Individual studio and outdoor headshot packages begin with Bronze; team bookings are custom quoted.',
      packages: [
        { name: 'Bronze', price: 99, editedImages: 1, includesRetouched: true, kinds: ['Business headshots', 'Actor headshots'], summary: 'One outfit and one retouched image; includes the unedited photos, private gallery, professional lighting, and direction.' },
        { name: 'Silver', price: 149, editedImages: 2, includesRetouched: true, kinds: ['Business headshots', 'Actor headshots'], summary: 'Two outfits and two retouched images.' },
        { name: 'Gold', price: 199, editedImages: 3, includesRetouched: true, kinds: ['Business headshots', 'Actor headshots'], summary: 'Three outfits and three retouched images.' },
        { name: 'Platinum', price: 249, editedImages: 4, includesRetouched: true, kinds: ['Business headshots', 'Actor headshots'], summary: 'Four outfits and four retouched images.' },
        { name: 'Diamond', price: 299, editedImages: 5, includesRetouched: true, kinds: ['Business headshots', 'Actor headshots'], summary: 'Five outfits and five retouched images.' },
      ],
    },
    'lindsay-van-norman': {
      price: 550, sourceUrl: 'https://www.lindsayvannorman.com/sessions', pricingModel: 'per session',
      description: 'NYC headshot sessions start with a 30-minute, one-look option; returning-client and student discounts are listed separately.',
      packages: [
        { name: 'One Look', price: 550, editedImages: 1, includesRetouched: true, kinds: ['Actor headshots', 'Business headshots'], summary: '30-minute session with 1 retouched image; includes a pre-shoot consultation, proofing gallery, and JPEG downloads of the full session.' },
        { name: 'Two Looks', price: 675, editedImages: 2, includesRetouched: true, kinds: ['Actor headshots', 'Business headshots', 'Multi-look'], summary: 'One-hour session with 2 looks and 2 retouched images.' },
        { name: 'Four-Five Looks', price: 850, editedImages: 4, includesRetouched: true, kinds: ['Actor headshots', 'Business headshots', 'Multi-look'], summary: '2.5-hour session with 4–5 looks and 4 retouched images.' },
      ],
    },
    'picme-headshots': {
      price: 275, sourceUrl: 'https://www.picmeheadshots.com/', pricingModel: 'per session',
      description: 'The official site says individual headshot sessions start at $275; corporate/team sessions are quoted separately.',
      packages: [{ name: 'Individual Headshot Session', price: 275, editedImages: null, includesRetouched: null, kinds: ['Business headshots', 'Personal branding'], summary: 'Officially listed individual-session starting rate. Specific session length and deliverables were not exposed in the checked page excerpt.' }],
    },
    'mozian-media': {
      price: 200, sourceUrl: 'https://mozianmedia.com/', pricingModel: 'per session',
      description: 'The Astoria studio starts at $200 for one look and one retouch. The 60- and 90-minute sessions list unlimited looks with different retouching allowances.',
      packages: [
        { name: 'Express', price: 200, editedImages: 1, includesRetouched: true, kinds: ['Actor headshots'], summary: '30 minutes, one look and one retouch. Additional retouches are $40 each.' },
        { name: 'The Professional', price: 300, editedImages: 3, includesRetouched: true, kinds: ['Actor headshots'], summary: '60 minutes, unlimited looks and three retouches. Additional retouches are $40 each.' },
        { name: 'The Marquee', price: 500, editedImages: 6, includesRetouched: true, kinds: ['Actor headshots'], summary: '90 minutes, unlimited looks and six retouches. Additional retouches are $40 each.' },
      ],
    },
    'emily-farthing-art': {
      price: 650, sourceUrl: 'https://www.emilyfarthingart.com/portfolio-build', pricingModel: 'per session',
      description: 'Emily Farthing lists separate actor-headshot and model-portfolio sessions. The studio actor session is priced at $650 for three top changes and twelve edited or retouched images.',
      packages: [{ name: 'Actor Headshots', price: 650, editedImages: 12, includesRetouched: true, kinds: ['Actor headshots'],
        summary: '90-minute studio session with three top changes, 12 edited or retouched images, a download gallery and commercial usage rights.' }],
    },
    'xanthe-elbrick': {
      price: 1695, sourceUrl: 'https://www.xantheelbrickphotography.com/headshots.html', pricingModel: 'per session',
      description: 'The official page lists a $1,695 standard headshot session. The photographer states there is no post-shoot editing; additional looks are listed at $95 each.',
      packages: [{ name: 'Standard Headshot Session', price: 1695, editedImages: null, includesRetouched: false, kinds: ['Actor headshots'], summary: '1–2 hours, up to 5 outfit changes, high-resolution images from the session; no post-shoot editing. Additional looks $95 each.' }],
    },
  };
  const pricing = researchedPricing[photographer.id];
  if (pricing) {
    const packages = pricing.packages.map(pkg => ({
      ...pkg,
      currency: 'USD',
      sourceUrl: pricing.sourceUrl,
      verifiedAt: pricingVerifiedAt,
    }));
    return {
      ...photographer,
      checked: pricingVerifiedAt === '2026-12-09' ? 'Dec 2026' : 'Nov 2026',
      description: pricing.description,
      startingPrice: pricing.price,
      startingPriceCurrency: 'USD',
      featuredPackage: packages.reduce((lowest, pkg) => pkg.price < lowest.price ? pkg : lowest),
      packages,
      pricingResearch: { sourceUrl: pricing.sourceUrl, verifiedAt: pricingVerifiedAt, pricingModel: pricing.pricingModel },
    };
  }
  if (photographer.id !== 'yellowbelly-photo') return photographer;
  const pricingSourceUrl = 'https://www.yellowbellyphoto.com/new-york/packages';
  const packages = [
    {
      name: 'The Reel', price: 495, currency: 'USD', editedImages: null, includesRetouched: null,
      kinds: ['Actor headshots'], summary: '60-minute studio session; image count is not specified. Hair and makeup are not provided. Student rate: $470.',
      sourceUrl: pricingSourceUrl, verifiedAt,
    },
    {
      name: 'The Sixty', price: 525, currency: 'USD', editedImages: 3, includesRetouched: null,
      kinds: ['Actor headshots'], summary: 'Includes 3 final edited images. Student rate: $495.',
      sourceUrl: pricingSourceUrl, verifiedAt,
    },
    {
      name: 'The Ninety', price: 625, currency: 'USD', editedImages: 5, includesRetouched: null,
      kinds: ['Actor headshots'], summary: 'Includes 5 final edited images. Student rate: $595.',
      sourceUrl: pricingSourceUrl, verifiedAt,
    },
    {
      name: 'The Publicity', price: 1975, currency: 'USD', editedImages: 10, includesRetouched: null,
      kinds: ['Personal branding', 'Actor headshots'], summary: 'Personal-brand package with 10 final edited images.',
      sourceUrl: pricingSourceUrl, verifiedAt,
    },
  ];
  return {
    ...photographer,
    checked: 'Nov 2026',
    city: 'New York',
    description: 'Yellowbelly’s New York studio publishes actor-headshot and reel packages. The cheapest regular listed package is The Reel at $495; a $470 student rate is shown separately.',
    settings: ['Studio'],
    startingPrice: 495,
    startingPriceCurrency: 'USD',
    featuredPackage: packages[0],
    packages,
    pricingResearch: { sourceUrl: pricingSourceUrl, verifiedAt, pricingModel: 'per session' },
  };
});

const nonProviderHosts = new Set(['www.photographer.org', 'photographer.org', 'www.bwayheadshots.com', 'bwayheadshots.com']);
const sourceCorrections = {
  'udb-headshots': { source: 'https://www.udbheadshots.com/', description: 'Studio actor headshots and artist portraits for NYC performers. Confirm current packages with the studio.', recheckPrice: true },
  'match-production': { source: 'https://www.match-production.com/', description: 'Match Production offers individual headshots, team photography and editorial portraits from its Midtown studio and on location.', recheckPrice: true },
  'james-maher': { source: 'https://jamesmaherphotography.com/business-and-executive-portraiture/' },
  'emily-farthing-art': { source: 'https://www.emilyfarthingart.com/portfolio-build' },
  'astoria-headshots': { sourceUnavailable: true },
  'authentic-imagery': { sourceUnavailable: true },
  'prince-printz-nyc': { sourceUnavailable: true },
  'signed-nyc': { sourceUnavailable: true },
};
function officialFaviconFor(source) {
  try {
    const page = new URL(source);
    if (page.protocol !== 'https:' || nonProviderHosts.has(page.hostname.toLowerCase())) return null;
    return `${page.origin}/favicon.ico`;
  } catch {
    return null;
  }
}

export const photographers = [...originalPhotographers, ...mappedProviders].map(photographer => ({
  ...photographer,
  ...sourceCorrections[photographer.id],
  ...(sourceCorrections[photographer.id]?.recheckPrice ? {
    startingPrice: null,
    packages: [{ name: 'Confirm current packages', price: null, editedImages: 0, kinds: [], summary: 'Ask the studio for its current prices and inclusions.' }],
    featuredPackage: { name: 'Confirm current packages', price: null, editedImages: 0, kinds: [], summary: 'Ask the studio for its current prices and inclusions.' },
  } : {}),
  ...(photographer.id === 'mark-diconzo-kmdeco' ? { previewSource: 'https://www.kmdecocreativesolutions.com/' } : {}),
  websitePreviewUrl: homepagePreviews[photographer.id],
  logoUrl: photographerBranding[photographer.id]?.logoUrl ?? officialFaviconFor(photographer.source),
  logoKind: photographerBranding[photographer.id]?.logoUrl
    ? (/favicon|\.ico(?:\?|$)/i.test(photographerBranding[photographer.id].logoUrl) ? 'favicon' : 'brand')
    : officialFaviconFor(photographer.source) ? 'favicon' : 'unavailable',
  instagramUrl: photographerBranding[photographer.id]?.instagramUrl ?? null,
}));
