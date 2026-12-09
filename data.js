/* ============================================================
   OgaFix — demo data (in production this lives in Supabase)
   ============================================================ */

const CATS = [
  { id:'ac',    label:'AC Repair & Fridge', icon:'wind',   from:2000 },
  { id:'gen',   label:'Generator Repair',   icon:'bat',    from:2500 },
  { id:'elec',  label:'Electrical',         icon:'zap',    from:2000 },
  { id:'plumb', label:'Plumbing',           icon:'drop',   from:2000 },
  { id:'solar', label:'Solar & Inverter',   icon:'sun',    from:4000 },
  { id:'appl',  label:'Appliance Repair',   icon:'box',    from:2500 }
];

const AREAS = ['Phase 2','Ganaja','Lokongoma','Felele','Adankolo','Gadabuje'];

const ARTISANS = [
  {
    id:'ade', name:'Adeyemi Ibrahim', short:'Adeyemi I.', trade:'AC Repair & Installation', cat:'ac',
    area:'Lokongoma', photo:'img/pro-ade.jpg', years:8, callout:3000, jobs:127, rating:4.9, reviewsN:48,
    available:true, top:true, since:'2025',
    bio:'I spent 6 years with an AC service company in Abuja before returning home to Lokoja. I work strictly by my rate card — no surprise charges. Specialties: split AC installation, gas refill, PCB repair, and full servicing.',
    verify:[
      ['NIN Verified','National ID checked against the NIMC registry — name and photo match'],
      ['Workshop Visited','Our field agent visited his workshop on Murtala Mohammed Way, Lokoja'],
      ['Guarantor Confirmed','Verified by a community leader in Lokongoma — signed form on file'],
      ['Bank & Phone Verified','Payout account and phone line registered in his own name']
    ],
    rates:[
      ['Basic Inspection / Diagnosis (call-out)', 3000],
      ['AC Service & Cleaning', 8000],
      ['AC Gas Refill (R22 / R410a)', 15000],
      ['Split AC Installation', 25000],
      ['PCB / Control Board Repair', 20000]
    ],
    portfolio:[
      { type:'ba', a:'img/ade-1a.jpg', b:'img/ade-1b.jpg', cap:'Full service & gas refill — 1.5HP split unit, Lokongoma' }
    ],
    reviews:[
      { n:'Halima Sule', a:'Lokongoma', d:'2 weeks ago', r:5, t:'My AC stopped cooling during the heat. Adeyemi diagnosed it in minutes, quoted the exact price, and refilled the gas same day. I only released the money after checking how cold it was — sweet system.' },
      { n:'Barr. Sani Omeiza', a:'Phase 2', d:'1 month ago', r:5, t:'Second time booking him. Installs split units neatly and cleans up after himself. Escrow makes me trust the process.' },
      { n:'Mrs. Eunice Adebayo', a:'Ganaja', d:'1 month ago', r:4, t:'Came slightly late because of rain but called ahead. Work was solid, price exactly as on his rate card.' }
    ],
    phone:'0803 441 2241'
  },
  {
    id:'chinedu', name:'Chinedu Okafor', short:'Chinedu O.', trade:'Generator Repair & Servicing', cat:'gen',
    area:'Ganaja', photo:'img/pro-chinedu.jpg', years:11, callout:2500, jobs:204, rating:4.8, reviewsN:63,
    available:true, top:true, since:'2025',
    bio:'11 years fixing generators — from small 2.5kVA "I better pass my neighbour" sets to 10kVA units. I carry my own tools and genuine parts, and I test everything in front of you before leaving your compound.',
    verify:[
      ['NIN Verified','National ID checked against the NIMC registry — name and photo match'],
      ['Workshop Visited','Our field agent visited his workshop along Ganaja Road, Lokoja'],
      ['Guarantor Confirmed','Verified by the secretary of the Ganaja mechanics association'],
      ['Bank & Phone Verified','Payout account and phone line registered in his own name']
    ],
    rates:[
      ['Basic Inspection / Diagnosis (call-out)', 2500],
      ['Oil & Filter Change', 7500],
      ['Carburetor Cleaning', 6000],
      ['Full Servicing (small gen)', 10000],
      ['Alternator Rewind', 35000]
    ],
    portfolio:[
      { type:'photo', src:'img/chinedu-1a.jpg', cap:'Mid-service: full teardown & cleaning of a 5.5kVA set — Ganaja' }
    ],
    reviews:[
      { n:'Emeka Okolo', a:'Ganaja', d:'3 weeks ago', r:5, t:'My generator was knocking badly. He serviced it and changed the oil — now it runs like new. Held the money in escrow and released only when I heard it work.' },
      { n:'Aisha Bello', a:'Lokongoma', d:'2 months ago', r:5, t:'Honest man. Told me my alternator was fine and only the carburetor needed cleaning. Charged far less than I feared.' },
      { n:'Tope Ajayi', a:'Felele', d:'2 months ago', r:4, t:'Good job overall. Had to reschedule once but he communicated well on WhatsApp.' }
    ],
    phone:'0806 550 8130'
  },
  {
    id:'musa', name:'Musa Abdullahi', short:'Musa A.', trade:'Electrician — Wiring & Repairs', cat:'elec',
    area:'Phase 2', photo:'img/pro-musa.jpg', years:9, callout:2000, jobs:156, rating:4.9, reviewsN:52,
    available:true, top:false, since:'2025',
    bio:'Certified electrician. I do house wiring, fault tracing, DB board upgrades and changeover wiring. Safety first — every job is tested with a meter before I leave your house.',
    verify:[
      ['NIN Verified','National ID checked against the NIMC registry — name and photo match'],
      ['Workshop Visited','Our field agent met him at his client site and verified his trade certificates'],
      ['Guarantor Confirmed','Verified by an Imam in Phase 2 — signed form on file'],
      ['Bank & Phone Verified','Payout account and phone line registered in his own name']
    ],
    rates:[
      ['Basic Inspection / Diagnosis (call-out)', 2000],
      ['Socket / Switch Replacement', 3500],
      ['Ceiling Fan Installation', 5000],
      ['House Wiring (per point)', 7000],
      ['DB Board Rework', 25000]
    ],
    portfolio:[],
    reviews:[
      { n:'Dr. Fatima Yusuf', a:'Phase 2', d:'1 week ago', r:5, t:'Rewired our kitchen sockets neatly and fixed the earthing issue. Very professional — he even wore covers on his shoes.' },
      { n:'John Akpa', a:'Adankolo', d:'3 weeks ago', r:5, t:'Fixed a fault two other electricians could not trace. Money sat in escrow until I confirmed everything worked.' },
      { n:'Idris Musa', a:'Felele', d:'2 months ago', r:4, t:'Installed ceiling fans and replaced my DB board. Clean work, fair price.' }
    ],
    phone:'0705 220 3391'
  },
  {
    id:'emeka', name:'Emeka Nwosu', short:'Emeka N.', trade:'Plumber', cat:'plumb',
    area:'Felele', photo:'img/pro-emeka.jpg', years:6, callout:2000, jobs:89, rating:4.7, reviewsN:31,
    available:false, top:false, since:'2025',
    bio:'I handle leaks, blockages, WC and sink installation, water pumps and full bathroom reworks. I give the exact price before I start, and my work carries a 24-hour guarantee.',
    verify:[
      ['NIN Verified','National ID checked against the NIMC registry — name and photo match'],
      ['Workshop Visited','Verified at his materials shop near Felele market'],
      ['Guarantor Confirmed','Verified by a parish leader in Felele — signed form on file'],
      ['Bank & Phone Verified','Payout account and phone line registered in his own name']
    ],
    rates:[
      ['Basic Inspection / Diagnosis (call-out)', 2000],
      ['Leak Fix', 5000],
      ['WC / Sink Installation', 8000],
      ['Water Pump Installation', 15000],
      ['Full Bathroom Rework', 60000]
    ],
    portfolio:[],
    reviews:[
      { n:'Chinaza E.', a:'Felele', d:'2 weeks ago', r:5, t:'Fixed the leaking pipe under our kitchen sink in under an hour. No more water on the floor.' },
      { n:'Babatunde G.', a:'Lokongoma', d:'1 month ago', r:4, t:'Did our bathroom rework over two days. Quality is good; he even helped me buy materials at cost.' },
      { n:'Hassana Idris', a:'Gadabuje', d:'2 months ago', r:5, t:'Installed our water pump properly after a neighbour\'s own failed twice. He tested everything before leaving.' }
    ],
    phone:'0810 664 7789'
  },
  {
    id:'tunde', name:'Tunde Babalola', short:'Tunde B.', trade:'Solar & Inverter Systems', cat:'solar',
    area:'Phase 2', photo:'img/pro-tunde.jpg', years:5, callout:4000, jobs:63, rating:4.8, reviewsN:24,
    available:true, top:true, since:'2025',
    bio:'Solar and inverter specialist with honest advice on system sizing. I only install quality panels and batteries with proper protection — no borrowed bars, no guesswork.',
    verify:[
      ['NIN Verified','National ID checked against the NIMC registry — name and photo match'],
      ['Workshop Visited','Our field agent visited his installation store in Phase 2'],
      ['Guarantor Confirmed','Verified by a retired NEPA engineer — signed form on file'],
      ['Bank & Phone Verified','Payout account and phone line registered in his own name']
    ],
    rates:[
      ['Site Assessment (call-out)', 4000],
      ['Battery Replacement', 12000],
      ['Solar Panel Mounting (per panel)', 8000],
      ['Inverter Install (1.5–2.5kVA)', 40000],
      ['Full Home System', 0]
    ],
    portfolio:[],
    reviews:[
      { n:'Engr. Kolo Ibrahim', a:'Phase 2', d:'3 weeks ago', r:5, t:'Full inverter plus 4 panels installed. He sized the system honestly instead of selling me the biggest package.' },
      { n:'Mrs. Jummai Adetu', a:'Lokongoma', d:'1 month ago', r:5, t:'Light no dey go again for our house. Neat cabling and he labelled everything.' },
      { n:'Femi Olorunyomi', a:'Ganaja', d:'6 weeks ago', r:4, t:'Assessment fee was worth it — I got a written quote with three options.' }
    ],
    phone:'0902 118 4455'
  },
  {
    id:'amaka', name:'Amaka Obi', short:'Amaka O.', trade:'Fridge & Appliance Repair', cat:'appl',
    area:'Adankolo', photo:'img/pro-amaka.jpg', years:7, callout:2500, jobs:112, rating:4.8, reviewsN:37,
    available:true, top:false, since:'2025',
    bio:'I repair fridges, freezers, washing machines and microwaves. One of the few women in this trade in Lokoja — my work speaks for me. Genuine parts only, with warranty on every job.',
    verify:[
      ['NIN Verified','National ID checked against the NIMC registry — name and photo match'],
      ['Workshop Visited','Our field agent visited her shop on Adankolo Road, Lokoja'],
      ['Guarantor Confirmed','Verified by the chairlady of her traders association — signed form on file'],
      ['Bank & Phone Verified','Payout account and phone line registered in her own name']
    ],
    rates:[
      ['Basic Inspection / Diagnosis (call-out)', 2500],
      ['Microwave Repair', 6500],
      ['Fridge Gas Refill', 12000],
      ['Washing Machine Repair', 10000],
      ['Compressor Replacement', 45000]
    ],
    portfolio:[],
    reviews:[
      { n:'Ngozi Dike', a:'Adankolo', d:'1 week ago', r:5, t:'My fridge stopped freezing; she replaced the thermostat and regassed it. Cheaper than buying a new one.' },
      { n:'Abdul R.', a:'Phase 2', d:'3 weeks ago', r:5, t:'Fixed our washing machine that just spins without washing. She explained the fault clearly and showed me the bad part.' },
      { n:'Deji Aina', a:'Ganaja', d:'2 months ago', r:4, t:'Good with small appliances too — fixed our microwave. Slight delay but worth the wait.' }
    ],
    phone:'0813 902 6614'
  }
];

/* Pending verification queue for the admin panel */
const APPS = [
  { name:'Ibrahim Danjuma', trade:'Painter & Wall Finishing', area:'Gadabuje', docs:['NIN slip','Workshop photo','Guarantor form'] },
  { name:'Grace Adeyinka',  trade:'Home & Office Cleaning',   area:'Ganaja',  docs:['NIN slip','Passport photo','Guarantor form'] }
];
