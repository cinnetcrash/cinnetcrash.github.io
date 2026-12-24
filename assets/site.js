(function () {
  'use strict';

  /* ------------------------------------------------------------------ data */
  // Each text is [English, Turkish]. Edit here; the page is rendered from it.

  var TAGS = [
    [['Phage genomics', 'Faj genomiği'], 't'],
    [['Antimicrobial resistance', 'Antimikrobiyal direnç'], 't'],
    [['Genomic epidemiology', 'Genomik epidemiyoloji'], 'a'],
    [['Food-borne pathogens', 'Gıda kaynaklı patojenler'], 'a'],
    [['Nanopore sequencing', 'Nanopore dizileme'], 'c'],
    [['Reproducible pipelines', 'Tekrarlanabilir iş akışları'], 'c'],
    [['Phylogenetics', 'Filogenetik'], 'g'],
    [['One Health', 'Tek Sağlık'], 'g']
  ];

  var EDU = [
    ['2019 – 2025', ['PhD, Microbiology', 'Doktora, Mikrobiyoloji']],
    ['2016 – 2019', ['MSc, Microbiology', 'Yüksek lisans, Mikrobiyoloji']],
    ['2010 – 2016', ['DVM, Veterinary Medicine', 'Veteriner Hekimliği (DVM)']]
  ];
  var EDU_ORG = ['Ankara University, Faculty of Veterinary Medicine', 'Ankara Üniversitesi, Veteriner Fakültesi'];

  // Fill in role and unit for the DTU entry when they are final.
  var XP = [
    { now: true, when: ['Now', 'Şimdi'],
      role: ['Technical University of Denmark (DTU)', 'Danimarka Teknik Üniversitesi (DTU)'],
      org: ['Denmark', 'Danimarka'], what: null },
    { when: ['Mar 2026 –', 'Mart 2026 –'],
      role: ['Member, Mic2Food COST Action', 'Üye, Mic2Food COST Aksiyonu'],
      org: ['COST, European Cooperation in Science and Technology', 'COST, Avrupa Bilim ve Teknoloji İşbirliği'],
      what: ['Food safety and genomic epidemiology research across Europe.', 'Avrupa çapında gıda güvenliği ve genomik epidemiyoloji araştırmaları.'] },
    { when: ['Apr 2026', 'Nisan 2026'],
      role: ['Visiting researcher', 'Misafir araştırmacı'],
      org: ['DTU National Food Institute, ESCMID Observership', 'DTU Ulusal Gıda Enstitüsü, ESCMID Observership'],
      what: ['Genomic surveillance of food-borne pathogens (Salmonella, STEC), comparative AMR genomics, and cluster analyses of bacterial, plasmid and phage genomes on HPC.', 'Gıda kaynaklı patojenlerin (Salmonella, STEC) genomik sürveyansı, karşılaştırmalı AMR genomiği; HPC üzerinde bakteri, plazmid ve faj genomlarının küme analizleri.'] },
    { when: ['Jul 2025 –', 'Temmuz 2025 –'],
      role: ['National Professional Officer, Laboratories', 'Ulusal Uzman, Laboratuvarlar'],
      org: ['World Health Organization, Türkiye', 'Dünya Sağlık Örgütü, Türkiye'], what: null },
    { when: ['Jan 2025 –', 'Ocak 2025 –'],
      role: ['Scientific researcher', 'Bilimsel araştırmacı'],
      org: ['Ankara University', 'Ankara Üniversitesi'], what: null },
    { when: ['Aug 2023 –', 'Ağustos 2023 –'],
      role: ['Co-chair, Bioinformatics Pipelines and Data Visualization working group', 'Eş başkan, Biyoinformatik İş Akışları ve Veri Görselleştirme çalışma grubu'],
      org: ['PHA4GE, Public Health Alliance for Genomic Epidemiology', 'PHA4GE, Public Health Alliance for Genomic Epidemiology'],
      what: ['Pipeline and data visualization standards for sequencing-based pathogen surveillance.', 'Dizileme tabanlı patojen sürveyansı için iş akışı ve veri görselleştirme standartları.'] },
    { when: ['Dec 2021 – Dec 2024', 'Aralık 2021 – Aralık 2024'],
      role: ['Bioinformatics specialist', 'Biyoinformatik uzmanı'],
      org: ['World Health Organization, Türkiye', 'Dünya Sağlık Örgütü, Türkiye'],
      what: ['Next-generation sequencing and bioinformatics support, data linkage systems, a monthly seminar series and bioinformatics training; laboratory and surveillance pillar of the earthquake response.', 'Yeni nesil dizileme ve biyoinformatik desteği, veri bağlantı sistemleri, aylık seminer serisi ve biyoinformatik eğitimleri; deprem müdahalesinde laboratuvar ve sürveyans ayağı.'] },
    { when: ['Aug 2017 – Dec 2021', 'Ağustos 2017 – Aralık 2021'],
      role: ['Regional director', 'Bölge müdürü'],
      org: ['Bioeksen R&D Technologies', 'Bioeksen Ar-Ge Teknolojileri'],
      what: ['Molecular diagnostics for infectious agents; led the first SARS-CoV-2 PCR kit project and contributed to a sequencing kit for Oxford Nanopore platforms.', 'Enfeksiyöz etkenlere yönelik moleküler tanı; ilk SARS-CoV-2 PCR kiti projesinin liderliği ve Oxford Nanopore platformları için dizileme kitine katkı.'] },
    { when: ['Dec 2016 – May 2017', 'Aralık 2016 – Mayıs 2017'],
      role: ['Researcher', 'Araştırmacı'],
      org: ['TÜBİTAK', 'TÜBİTAK'],
      what: ['Salmonella serotyping from poultry and food for the national control programme.', 'Ulusal kontrol programı için kanatlı ve gıda kaynaklı Salmonella serotiplendirmesi.'] }
  ];

  var PUBS = [
    { y: 2026, t: 'Novel Enterococcus phages identified through comprehensive screening to control contamination in chicken meat',
      a: 'Onaran Acar B, Erdinç AN, Yıldız T, Cengiz G, Çufaoğlu G, Ünal G, Göncüoğlu M, Erol İ, Ayaz ND.',
      j: 'Journal of the Science of Food and Agriculture', v: '', d: '10.1002/jsfa.70607' },
    { y: 2025, t: 'Enhancing public health surveillance: a comparative study of platform-specific and hybrid assembly approaches in SARS-CoV-2 genome sequencing',
      a: 'Coşgun Y, Yalçın S, Dedeoğlu E, Ünal G, Kopp K, Musul B, Sağtaş E, Raftery P, Korukluoğlu G, Kaygusuz S.',
      j: 'Microbial Genomics', v: '11(7)', d: '10.1099/mgen.0.001357' },
    { y: 2024, t: 'Genomic surveillance during the first two years of the COVID-19 pandemic – country experience and lessons learned from Türkiye',
      a: 'Yalçın S, Coşgun Y, Dedeoğlu E, Kopp K, Bayrakdar F, Ünal G, Musul B, Sağtaş E, Korukluoğlu G, Raftery P, Kaygusuz S.',
      j: 'Frontiers in Public Health', v: '12:1332109', d: '10.3389/fpubh.2024.1332109' },
    { y: 2024, t: 'Molecular Epidemiology of Fowl Aviadenoviruses in Broiler Chickens from Vaccinated and Nonvaccinated Breeders',
      a: 'Bıçakcıoğlu T, Müştak HK, Sarıçam İnce S, Yörük Ş, Ünal G.',
      j: 'Avian Diseases', v: '68(3):209-216', d: '10.1637/aviandiseases-D-24-00017' },
    { y: 2022, t: 'Detection of <i>Microsporum canis</i> and <i>Trichophyton mentagrophytes</i> by loop-mediated isothermal amplification (LAMP) and real-time quantitative PCR (qPCR) methods',
      a: 'Müştak HK, Ünal G, Başak Müştak İ.',
      j: 'Veterinary Dermatology', v: '33(6):516-522', d: '10.1111/vde.13111' },
    { y: 2022, t: 'The Association of Intrauterine Antimicrobial Resistant <i>Trueperella pyogenes</i> with Cytological Endometrial Inflammation Status in Repeat Breeder Cows',
      a: 'Yazlık MO, Başak Müştak İ, Ünal G, Kaya U.',
      j: 'Pakistan Journal of Zoology', v: '54(1):115-121', d: '' },
    { y: 2020, t: 'Base study for the establishment of national Salmonella control program in hatching farms and table eggs in Turkey',
      a: 'Diker KS, Göncüoğlu M, Şahin G, Akan M, Gürcan İS, Müştak HK, Ayaz ND, Sarıçam S, Salar MÖ, Açıkalın HD, Ünal G, Çöven F, Dakman A, Gülaçtı İ, Uzunboy EN.',
      j: 'Turkish Journal of Veterinary & Animal Sciences', v: '44(2):343-349', d: '10.3906/vet-1908-2' }
  ];

  var ST = { active: ['Active', 'Yürürlükte'], done: ['Completed', 'Sonuçlandı'], review: ['Under review', 'Başvuruda'] };
  var ROLE = {
    con: ['Consultant', 'Danışman'], res: ['Researcher', 'Araştırmacı'],
    fel: ['Research fellow (MSc)', 'Burslu araştırmacı (YL)'], nat: ['National consultant', 'Ulusal danışman']
  };
  var RUSP = ['Research Universities Support Programme', 'Araştırma Üniversiteleri Destek Programı'];
  var GRANTS = [
    { t: ['Detection of antibiotic resistance via impedance measurement using a phage and CRISPR-integrated microfluidic platform', 'Faj ve CRISPR entegre mikroakışkan platform ile empedans ölçümüne dayalı antibiyotik direnç tespiti'],
      p: ['TÜBİTAK 1001, 125Z992', 'TÜBİTAK 1001, 125Z992'], r: 'con', w: ['May 2026 – Nov 2028', 'May 2026 – Kas 2028'], s: 'active' },
    { t: ['Relationship between the tumour microenvironment and the tumour microbiome, and potential immunogenetic biomarkers, in feline mammary tumours', 'Kedi meme tümörlerinde tümör mikroçevresinin tümör mikrobiyomuyla ilişkisi ve potansiyel immunogenetik biyobelirteçler'],
      p: ['TÜBİTAK 1001, 125O410', 'TÜBİTAK 1001, 125O410'], r: 'con', w: ['Feb 2026 – Aug 2028', 'Şub 2026 – Ağu 2028'], s: 'active' },
    { t: ['ESKAPE-E bacteria posing a food safety risk in wild animals: presence, genomic surveillance of antimicrobial resistance, and bioinformatics methods that ease resistance monitoring', 'Gıda güvenliği açısından risk oluşturan ESKAPE-E grubu bakterilerin yaban hayvanlarında varlığı, antimikrobiyal direncin genomik sürveyansı ve direnç izlemesini kolaylaştıran biyoinformatik yöntemler'],
      p: RUSP, r: 'res', w: ['', ''], s: 'active' },
    { t: ['Milk microbiome, miRNome and multi-omics profiles during diagnosis and after treatment in cows with subclinical mastitis', 'Subklinik mastitisli ineklerde tanı ve tedavi sonrası süreçte sütte mikrobiyom, mirnome ve çoklu omik profiller'],
      p: RUSP, r: 'res', w: ['', ''], s: 'active' },
    { t: ['Feed additives during forced moulting in laying hens: second-period egg yield and quality, immunity, gut health, gene expression and bone health', 'Zorlamalı tüy dökümünde yem katkı maddelerinin yumurta tavuklarında ikinci dönem verim ve kalite, bağışıklık, bağırsak sağlığı, gen ekspresyonu ve kemik sağlığına etkisi'],
      p: ['Directed project, Ankara University', 'Güdümlü proje, Ankara Üniversitesi'], r: 'res', w: ['', ''], s: 'active' },
    { t: ['Hybrid pathotypes and virulence potential of <i>Escherichia coli</i> from different animal food production models, and a real-time PCR kit for control', 'Farklı hayvansal gıda üretim modellerinden izole edilen <i>Escherichia coli</i>\'lerde hibrit patotipler ve virülens potansiyeli; kontrole yönelik real-time PCR kiti'],
      p: RUSP, r: 'res', w: ['', ''], s: 'review' },
    { t: ['Public health significance of <i>Acinetobacter baumannii</i> in food-producing animals and meat; a real-time PCR kit and a bacteriophage preparation for control', 'Gıda değeri olan hayvanlarda ve etlerde <i>Acinetobacter baumannii</i>\'nin halk sağlığı açısından önemi; kontrole yönelik real-time PCR kiti ve bakteriyofaj preparatı'],
      p: ['ADEP', 'ADEP'], r: 'res', w: ['2023', '2023'], s: 'done' },
    { t: ['Public health significance of <i>Vibrio</i> species in farmed fresh and saltwater fish, and a multiplex qPCR method for their detection', 'Tatlı ve tuzlu sularda yetiştirilen balıklarda <i>Vibrio</i> türlerinin halk sağlığı açısından önemi ve teşhise yönelik çoklu qPCR yöntemi'],
      p: ['BAP, Ankara University', 'BAP, Ankara Üniversitesi'], r: 'res', w: ['', ''], s: 'done' },
    { t: ['Strengthening national capacities in the scope of COVID-19', 'COVID-19 kapsamında ulusal kapasitelerin güçlendirilmesi'],
      p: ['IPA II, EU pre-accession funding', 'IPA II, AB katılım öncesi fonu'], r: 'nat', w: ['', ''], s: 'done' },
    { t: ['qPCR and LAMP-based rapid diagnostic kits for common dermatophytes in cats and dogs', 'Kedi ve köpeklerde sık görülen dermatofitlerin teşhisine yönelik qPCR ve LAMP tabanlı hızlı tanı kitleri'],
      p: ['BAP, Ankara University', 'BAP, Ankara Üniversitesi'], r: 'res', w: ['2020', '2020'], s: 'done' },
    { t: ['Surveillance of Salmonella from poultry and foods and development of control programmes', 'Kanatlı hayvanlardan ve gıdalardan Salmonella izlenmesi ve kontrol programlarının geliştirilmesi'],
      p: ['TÜBİTAK 1003, 113R036', 'TÜBİTAK 1003, 113R036'], r: 'fel', w: ['May 2014 – May 2017', 'May 2014 – May 2017'], s: 'done' }
  ];

  var SOFT = [
    { n: 'phage_analysis', l: 'Nextflow', k: 't', u: 'https://github.com/cinnetcrash/phage_analysis',
      d: ['Bacteriophage discovery and characterization pipeline: assembly, CheckV, lifestyle, annotation and taxonomy in one run.', 'Bakteriyofaj keşif ve karakterizasyon iş akışı: assembly, CheckV, yaşam döngüsü, anotasyon ve taksonomi tek çalıştırmada.'] },
    { n: 'gelidonyAMR', l: 'Nextflow', k: 'a', u: 'https://github.com/cinnetcrash/gelidonyamr',
      d: ['Salmonella Infantis genome assembly, AMR profiling, MLST and cgMLST typing. Written for my PhD.', 'Salmonella Infantis genom assembly, AMR profilleme, MLST ve cgMLST tiplemesi. Doktora çalışmam için yazıldı.'] },
    { n: 'GenomePlatform', l: 'Python', k: 'c', u: 'https://github.com/cinnetcrash/GenomePlatform',
      d: ['Automated bacterial genome analysis with assisted interpretation and PCR primer design. Research use only.', 'Otomatik bakteri genom analizi, destekli yorumlama ve PCR primer tasarımı. Yalnızca araştırma amaçlı.'] },
    { n: 'reffree-amr-gwas', l: 'Python', k: 't', u: 'https://github.com/cinnetcrash/reffree-amr-gwas',
      d: ['Reference-free AMR GWAS on unitigs with pyseer, plus a mobility score for each candidate determinant.', 'Unitig tabanlı, referanssız AMR GWAS (pyseer) ve her aday belirleyici için mobilite skoru.'] },
    { n: 'DesignLab', l: 'Python', k: 'g', u: 'https://github.com/cinnetcrash/designlab',
      d: ['Conservation-aware PCR and qPCR primer design: NCBI search, MAFFT alignment, Primer3 on conserved blocks, in-silico validation.', 'Korunmuşluğu gözeten PCR/qPCR primer tasarımı: NCBI arama, MAFFT hizalama, korunmuş bloklarda Primer3, in-silico doğrulama.'] },
    { n: 'Lgarvieae-cgMLST', l: 'chewBBACA', k: 'a', u: 'https://github.com/cinnetcrash/Lgarvieae-cgMLST',
      d: ['Core genome MLST schema for Lactococcus garvieae: 1100 loci built from 247 quality-checked genomes.', 'Lactococcus garvieae için cgMLST şeması: kalite kontrolünden geçmiş 247 genomdan 1100 lokus.'] },
    { n: 'gene_platter', l: 'Python', k: 'c', u: 'https://github.com/cinnetcrash/gene_platter',
      d: ['Interactive view of accessory and core genes over time.', 'Aksesuar ve çekirdek genlerin zaman içindeki etkileşimli görünümü.'] },
    { n: 'EQA demo', l: 'Web', k: 'g', u: 'https://cinnetcrash.github.io/EQA_demo/',
      d: ['Interactive walk through a WGS-based outbreak investigation of carbapenem-resistant Acinetobacter baumannii (fictitious training scenario).', 'Karbapenem dirençli Acinetobacter baumannii salgınının WGS tabanlı incelemesi üzerine etkileşimli alıştırma (kurgusal eğitim senaryosu).'] },
    { n: 'GenomeHunter', l: 'Web', k: 't', u: 'https://cinnetcrash.github.io/genomehunter/',
      d: ['A browser game that takes children from a DNA sample to a finished genome.', 'Çocukları DNA örneğinden tamamlanmış genoma götüren bir tarayıcı oyunu.'] }
  ];

  var VIDEOS = [
    ['aECvZLTepWo', 'Unicycler Tutorial: Hybrid Bacterial Genome Assembly Explained', 'tool'],
    ['Qxq_XYKrp_Y', 'Kraken 2 Tutorial: Metagenomic Read Classification Explained', 'tool'],
    ['59pPuhRVUWA', 'SAMtools and BCFtools Tutorial: BAM, Coverage, Variant Calling', 'tool'],
    ['-j_W7AuWVr0', 'Panaroo Tutorial: Bacterial Pangenome Analysis Explained', 'tool'],
    ['aUK4Gq-As3c', 'Bakta Tutorial: Bacterial Genome Annotation Explained', 'tool'],
    ['SdBc0TsQBGM', 'Pharokka Tutorial: Bacteriophage Genome Annotation Explained', 'tool'],
    ['YxPst9yuKHw', 'AMRFinderPlus Tutorial: Find Antimicrobial Resistance Genes', 'tool'],
    ['wIafolGbMJM', 'QUAST Tutorial: Compare Genome Assemblies (N50, NA50, Misassemblies)', 'tool'],
    ['d5p1bDZlzys', 'IQ-TREE 2 Tutorial: Phylogenetic Tree, Model and Branch Support', 'tool'],
    ['LaO24Hd_khI', 'BUSCO Tutorial: Genome Assembly Completeness Explained', 'tool'],
    ['oSs-R83khRY', 'MOB-suite Tutorial: Plasmid Reconstruction and Typing', 'tool'],
    ['YSN1MokgtrE', 'NanoPlot Tutorial: Nanopore Read Quality Control (NanoPack)', 'tool'],
    ['L5-3T_d4Bac', 'fastp Tutorial: FASTQ Quality Control and Trimming in One Pass', 'tool'],
    ['dPf2aFwFpUw', 'CheckV Tutorial: Viral Genome Completeness and Quality', 'tool'],
    ['RHD8QB4feMk', 'nf-core/bacass Tutorial: How to Read a Nextflow Pipeline Run', 'tool'],
    ['lhFbF0iKS5s', 'Core Competencies in Public Health Bioinformatics: Tools to Trust', 'idea'],
    ['RNaTc39VCpM', 'Illumina vs Nanopore vs PacBio: How Sequencers Read DNA', 'idea'],
    ['BlSDppOUuFw', 'Long Reads Explained: How Nanopore and PacBio Close Genomes', 'idea'],
    ['Ddly2sGNqds', 'Read Quality Control Explained: Phred Scores, Trimming, Coverage', 'idea'],
    ['YnK-8V9PpYg', 'How to Read a Sequencing QC Report, Step by Step', 'idea'],
    ['Hojsveripfw', 'What Is Genome Assembly: k-mers and De Bruijn Graphs in 1 Minute', 'idea'],
    ['KX6aEqR5cSI', 'Why Genome Assemblies Break: Sequencing Errors and Repeats', 'idea'],
    ['DzBv3Xb-YDU', 'Assembly Quality Control: N50, Completeness and Contamination', 'idea'],
    ['eV21sRYr91k', 'Gene Prediction Explained: From Contigs to Genes (ORFs)', 'idea'],
    ['Fl-gMq-fiN4', 'How Antimicrobial Resistance Genes Are Found in a Genome', 'idea'],
    ['LBikqVRup18', 'Reproducible Bioinformatics Pipelines: Bash, Conda, Docker, Nextflow', 'idea'],
    ['KFlluUtXKWA', 'How do bacteria become resistant?', 'idea']
  ];
  var VGROUPS = [
    ['all', ['All videos', 'Tüm videolar']],
    ['tool', ['Tool tutorials', 'Araç eğitimleri']],
    ['idea', ['Concepts', 'Kavramlar']]
  ];

  var GENES = [
    ['about', ['About', 'Hakkımda'], 'a'],
    ['experience', ['Experience', 'Deneyim'], 'c'],
    ['publications', ['Publications', 'Yayınlar'], 'g'],
    ['projects', ['Projects', 'Projeler'], 't'],
    ['software', ['Software', 'Yazılım'], 'a'],
    ['videos', ['Videos', 'Videolar'], 'c']
  ];

  /* --------------------------------------------------------------- helpers */
  var lang = 'en';
  var L = function (pair) { return pair[lang === 'tr' ? 1 : 0]; };
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var col = function (k) { return 'var(--' + k + ')'; };

  /* ---------------------------------------------------------- genome map */
  var C = 300;
  function pt(r, deg) {
    var a = deg * Math.PI / 180;
    return (C + r * Math.sin(a)).toFixed(2) + ' ' + (C - r * Math.cos(a)).toFixed(2);
  }
  function arc(r, a0, a1) { // open arc, clockwise when a1 > a0
    var large = Math.abs(a1 - a0) > 180 ? 1 : 0, sweep = a1 > a0 ? 1 : 0;
    return 'M' + pt(r, a0) + 'A' + r + ' ' + r + ' 0 ' + large + ' ' + sweep + ' ' + pt(r, a1);
  }
  function rng(seed) { // mulberry32, so the map is the same on every visit
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function drawGenome() {
    var rand = rng(20261224), s = '', i, a;

    s += '<defs><clipPath id="face"><circle cx="300" cy="300" r="92"/></clipPath>' +
         '<radialGradient id="halo"><stop offset="55%" stop-color="#5BE7FF" stop-opacity="0"/><stop offset="80%" stop-color="#9B7BFF" stop-opacity=".16"/><stop offset="100%" stop-color="#9B7BFF" stop-opacity="0"/></radialGradient></defs>';
    s += '<circle cx="300" cy="300" r="298" fill="url(#halo)"/>';

    // scale ring
    s += '<g stroke="#3A4687">';
    for (a = 0; a < 360; a += 5) {
      var long = a % 30 === 0;
      s += '<path d="M' + pt(long ? 258 : 263, a) + 'L' + pt(270, a) + '" stroke-width="' + (long ? 1.6 : 1) + '"/>';
    }
    s += '</g><circle cx="300" cy="300" r="270" fill="none" stroke="#3A4687"/>';

    // small CDS on both strands
    var cds = '', pos = 0, keys = ['a', 'c', 'g', 't'];
    while (pos < 356) {
      var len = 3 + rand() * 12, fwd = rand() > 0.42, pick = rand();
      var stroke = pick < 0.55 ? '#33407F' : col(keys[Math.floor(rand() * 4)]);
      if (pos + len > 358) len = 358 - pos;
      cds += '<path d="' + arc(fwd ? 178 : 164, pos, pos + len) + '" stroke="' + stroke + '" stroke-opacity="' + (pick < 0.55 ? 1 : 0.85) + '"/>';
      pos += len + 0.6 + rand() * 2.4;
    }
    s += '<g class="spin" fill="none" stroke-width="9">' + cds + '</g>';

    // GC skew as radial bars
    var skew = '', v = 0;
    for (i = 0; i < 180; i++) {
      v = v * 0.86 + (rand() - 0.5) * 9 + Math.sin(i / 180 * Math.PI * 2) * 1.6;
      var h = Math.max(-15, Math.min(15, v));
      skew += '<path d="M' + pt(124, i * 2) + 'L' + pt(124 + h, i * 2) + '" stroke="' + (h >= 0 ? col('a') : col('t')) + '"/>';
    }
    s += '<g class="spin rev" stroke-width="1.8" stroke-opacity=".8">' + skew + '</g>';
    s += '<circle cx="300" cy="300" r="124" fill="none" stroke="#3A4687" stroke-width=".8"/>';

    // portrait at the origin
    s += '<image href="images/portrait.jpg" x="208" y="208" width="184" height="184" clip-path="url(#face)" preserveAspectRatio="xMidYMid slice"/>';
    s += '<circle cx="300" cy="300" r="92" fill="none" stroke="#5BE7FF" stroke-width="1.5"/>';

    // six genes = six sections
    var span = 360 / GENES.length, gap = 5, r1 = 198, r2 = 244, rm = (r1 + r2) / 2, head = 7;
    GENES.forEach(function (g, n) {
      var a0 = n * span - span / 2 + gap / 2, a1 = a0 + span - gap, mid = (a0 + a1) / 2;
      var body = 'M' + pt(r2, a0) + 'A' + r2 + ' ' + r2 + ' 0 0 1 ' + pt(r2, a1 - head) +
                 'L' + pt(rm, a1) + 'L' + pt(r1, a1 - head) +
                 'A' + r1 + ' ' + r1 + ' 0 0 0 ' + pt(r1, a0) + 'Z';
      var upright = Math.cos(mid * Math.PI / 180) >= -0.01;
      var tp = upright ? arc(rm - 6, a0, a1) : arc(rm + 6, a1, a0);
      s += '<a class="gene" href="#' + g[0] + '" style="animation-delay:' + (0.15 + n * 0.09) + 's">' +
           '<path d="' + body + '" fill="' + col(g[2]) + '" stroke="' + col(g[2]) + '"/>' +
           '<path id="tp' + n + '" d="' + tp + '" fill="none"/>' +
           '<text text-anchor="middle"><textPath href="#tp' + n + '" startOffset="50%" data-gene="' + n + '">' + esc(L(g[1])) + '</textPath></text></a>';
    });

    $('genome').innerHTML = s;
  }

  /* ------------------------------------------------- console and coverage */
  var LINKS = [
    ['orcid', 'https://orcid.org/0000-0002-8996-7028'],
    ['scholar', 'https://scholar.google.com.hk/citations?user=-OZz_i8AAAAJ'],
    ['github', 'https://github.com/cinnetcrash'],
    ['linkedin', 'https://www.linkedin.com/in/gultekinunal/'],
    ['youtube', 'https://www.youtube.com/@microbialbioinformatics']
  ];
  function consoleLines() {
    return [
      ['whoami', esc(L(['veterinary microbiologist, bioinformatician (DVM, MSc, PhD)', 'veteriner mikrobiyolog, biyoinformatikçi (DVM, MSc, PhD)']))],
      ['ls research/', 'phage-genomics/&nbsp; amr/&nbsp; genomic-surveillance/&nbsp; one-health/'],
      ['ls links/', LINKS.map(function (l) { return '<a href="' + l[1] + '" target="_blank" rel="me noopener">' + l[0] + '</a>'; }).join('')]
    ];
  }
  var typed = false;
  function renderConsole(animate) {
    var box = $('console'), lines = consoleLines();
    var still = !animate || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (still) {
      box.innerHTML = lines.map(function (l) { return '<div class="cmd">' + l[0] + '</div><div>' + l[1] + '</div>'; }).join('') + '<div class="cmd"><span class="caret"></span></div>';
      typed = true; return;
    }
    box.innerHTML = '';
    var i = 0;
    (function next() {
      if (i >= lines.length) { box.insertAdjacentHTML('beforeend', '<div class="cmd"><span class="caret"></span></div>'); typed = true; return; }
      var cmd = document.createElement('div'); cmd.className = 'cmd'; box.appendChild(cmd);
      var text = lines[i][0], n = 0;
      (function key() {
        cmd.innerHTML = esc(text.slice(0, n)) + '<span class="caret"></span>';
        if (n++ < text.length) return setTimeout(key, 55);
        setTimeout(function () {
          cmd.textContent = text;
          box.insertAdjacentHTML('beforeend', '<div>' + lines[i][1] + '</div>');
          i++; setTimeout(next, 260);
        }, 220);
      })();
    })();
  }

  function drawCoverage() { // read-depth track closing the hero
    var rand = rng(7), d = 'M0 70', h = 26, x, bars = 150, w = 1200 / bars;
    for (x = 0; x < bars; x++) {
      h = Math.max(6, Math.min(62, h + (rand() - 0.5) * 14));
      var dip = (x > 52 && x < 58) ? 0.25 : 1; // one low-coverage region, as every real run has
      d += 'V' + (70 - h * dip).toFixed(1) + 'h' + w;
    }
    $('cov').innerHTML = '<path d="' + d + 'V70Z" fill="#141D48"/><path d="' + d + '" fill="none" stroke="#3A4687" stroke-width="1" vector-effect="non-scaling-stroke"/>';
  }

  /* ------------------------------------------------------------- sections */
  function renderLists() {
    $('tags').innerHTML = TAGS.map(function (t) {
      return '<li style="--k:' + col(t[1]) + '">' + esc(L(t[0])) + '</li>';
    }).join('');

    $('edu').innerHTML = EDU.map(function (e) {
      return '<dt>' + e[0] + '</dt><dd>' + esc(L(e[1])) + '<small>' + esc(L(EDU_ORG)) + '</small></dd>';
    }).join('');

    $('timeline').innerHTML = XP.map(function (x) {
      return '<li' + (x.now ? ' class="now"' : '') + '><span class="when">' + esc(L(x.when)) + '</span><span class="node"></span>' +
        '<div class="body"><h3>' + esc(L(x.role)) + '</h3><p class="org">' + esc(L(x.org)) + '</p>' +
        (x.what ? '<p class="what">' + esc(L(x.what)) + '</p>' : '') + '</div></li>';
    }).join('');

    $('pubs').innerHTML = PUBS.map(function (p) {
      var url = p.d ? 'https://doi.org/' + p.d : '';
      var title = url ? '<a href="' + url + '" target="_blank" rel="noopener">' + p.t + '</a>' : p.t;
      return '<li><span class="yr">' + p.y + '</span><div><h3>' + title + '</h3>' +
        '<p class="au">' + esc(p.a).replace('Ünal G', '<b>Ünal G</b>') + '</p>' +
        '<p class="jr"><i>' + esc(p.j) + '</i>' + (p.v ? ', ' + p.v : '') + (p.d ? ' · doi:' + p.d : '') + '</p></div></li>';
    }).join('');

    $('grants').innerHTML = GRANTS.map(function (g) {
      return '<div class="grant"><h3>' + L(g.t) + '</h3>' +
        '<p class="meta"><b>' + esc(L(g.p)) + '</b>' + esc(L(ROLE[g.r])) + (L(g.w) ? ', ' + esc(L(g.w)) : '') + '</p>' +
        '<span class="st ' + g.s + '">' + esc(L(ST[g.s])) + '</span></div>';
    }).join('');

    $('soft').innerHTML = SOFT.map(function (r) {
      return '<a class="repo" style="--k:' + col(r.k) + '" href="' + r.u + '" target="_blank" rel="noopener">' +
        '<h3>' + esc(r.n) + '</h3><p>' + esc(L(r.d)) + '</p><span>' + esc(r.l) + '</span></a>';
    }).join('');

    document.querySelectorAll('#genome [data-gene]').forEach(function (el) {
      el.textContent = L(GENES[+el.getAttribute('data-gene')][1]);
    });
  }

  /* --------------------------------------------------------------- videos */
  var vGroup = 'all', vCurrent = VIDEOS[0][0];
  function thumb(id, size) { return 'https://i.ytimg.com/vi/' + id + '/' + size + '.jpg'; }

  function showPoster(id) {
    var v = VIDEOS.filter(function (x) { return x[0] === id; })[0];
    vCurrent = id;
    $('player').innerHTML = '<img src="' + thumb(id, 'hqdefault') + '" alt="">' +
      '<button type="button" aria-label="' + esc((lang === 'tr' ? 'Oynat: ' : 'Play: ') + v[1]) + '">' + esc(v[1]) + '</button>';
    $('player').querySelector('button').onclick = function () { play(id); };
    markCurrent();
  }
  function play(id) {
    var v = VIDEOS.filter(function (x) { return x[0] === id; })[0];
    vCurrent = id;
    $('player').innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0" title="' + esc(v[1]) +
      '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>';
    markCurrent();
  }
  function markCurrent() {
    document.querySelectorAll('#vlist button').forEach(function (b) {
      b.setAttribute('aria-current', b.getAttribute('data-id') === vCurrent ? 'true' : 'false');
    });
  }
  function renderVideos() {
    $('vfilter').innerHTML = VGROUPS.map(function (g) {
      var n = g[0] === 'all' ? VIDEOS.length : VIDEOS.filter(function (v) { return v[2] === g[0]; }).length;
      return '<button type="button" role="tab" data-g="' + g[0] + '" aria-selected="' + (g[0] === vGroup) + '">' + esc(L(g[1])) + ' (' + n + ')</button>';
    }).join('');
    $('vlist').innerHTML = VIDEOS.filter(function (v) { return vGroup === 'all' || v[2] === vGroup; }).map(function (v) {
      return '<li><button type="button" data-id="' + v[0] + '"><img src="' + thumb(v[0], 'mqdefault') + '" alt="" loading="lazy" width="112" height="63"><span>' + esc(v[1]) + '</span></button></li>';
    }).join('');
    markCurrent();
    fitList();
  }
  function fitList() { // list is as tall as the player on wide screens
    $('vlist').style.maxHeight = $('player').offsetHeight + 'px';
  }

  /* ------------------------------------------------------------- language */
  function setLang(next) {
    lang = next === 'tr' ? 'tr' : 'en';
    document.documentElement.lang = lang;
    try { localStorage.setItem('gu-lang', lang); } catch (e) {}
    document.querySelectorAll('[data-tr]').forEach(function (el) {
      if (!el.hasAttribute('data-en')) el.setAttribute('data-en', el.innerHTML);
      el.innerHTML = el.getAttribute(lang === 'tr' ? 'data-tr' : 'data-en');
    });
    document.title = lang === 'tr' ? 'Gültekin Ünal, mikrobiyal genomik ve biyoinformatik' : 'Gültekin Ünal, microbial genomics and bioinformatics';
    renderLists();
    renderVideos();
    if (typed) renderConsole(false);
  }

  /* ----------------------------------------------------------------- init */
  var saved = null;
  try { saved = localStorage.getItem('gu-lang'); } catch (e) {}
  lang = saved || ((navigator.language || '').toLowerCase().indexOf('tr') === 0 ? 'tr' : 'en');

  drawGenome();
  drawCoverage();
  setLang(lang);
  renderConsole(true);
  showPoster(vCurrent);
  $('year').textContent = new Date().getFullYear();

  $('lang').addEventListener('click', function () { setLang(lang === 'tr' ? 'en' : 'tr'); });
  $('vfilter').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    vGroup = b.getAttribute('data-g'); renderVideos();
  });
  $('vlist').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    play(b.getAttribute('data-id'));
    if (window.innerWidth <= 900) $('player').scrollIntoView({ block: 'center' });
  });
  window.addEventListener('resize', fitList);

  // highlight the section in view in the top bar
  if ('IntersectionObserver' in window) {
    var links = {};
    document.querySelectorAll('#nav a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        Object.keys(links).forEach(function (k) { links[k].classList.toggle('on', k === en.target.id); });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    Object.keys(links).forEach(function (k) { var el = $(k); if (el) io.observe(el); });
  }
})();
