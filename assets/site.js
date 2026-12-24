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
      role: ['Postdoctoral researcher, bioinformatics specialist', 'Doktora sonrası araştırmacı, biyoinformatik uzmanı'],
      org: ['Technical University of Denmark (DTU), group of Rene S. Hendriksen', 'Danimarka Teknik Üniversitesi (DTU), [[Rene S. Hendriksen]] ekibi'],
      what: ['I work on bacterial genomics in Rene S. Hendriksen\'s team, with a focus on antimicrobial resistance and food-borne pathogens. My days go into genome assembly and annotation from short and long reads, comparative genomics and phylogenetics. I build the analysis pipelines so that every result can be reproduced, and I turn sequencing data into findings that research and surveillance teams can act on.',
             'Rene S. Hendriksen ekibinde bakteri genomiği üzerine çalışıyorum; odağım antimikrobiyal direnç ve gıda kaynaklı patojenler. Günlerim kısa ve uzun okumalardan genom birleştirme ve anotasyon, karşılaştırmalı genomik ve filogenetik ile geçiyor. Her sonucun yeniden üretilebilmesi için analiz iş akışlarını kuruyor, dizileme verisini araştırma ve sürveyans ekiplerinin kullanabileceği bulgulara dönüştürüyorum.'] },
    { when: ['Mar 2026 –', 'Mart 2026 –'],
      role: ['Member, Mic2Food COST Action', 'Üye, [[Mic2Food]] COST Aksiyonu'],
      org: ['COST, European Cooperation in Science and Technology', 'COST, Avrupa Bilim ve Teknoloji İşbirliği'],
      what: ['Food safety and genomic epidemiology research across Europe.', 'Avrupa çapında gıda güvenliği ve genomik epidemiyoloji araştırmaları.'] },
    { when: ['Apr 2026', 'Nisan 2026'],
      role: ['Visiting researcher', 'Misafir araştırmacı'],
      org: ['DTU National Food Institute, ESCMID Observership', 'DTU Ulusal Gıda Enstitüsü, [[ESCMID Observership]]'],
      what: ['Genomic surveillance of food-borne pathogens (Salmonella, STEC), comparative AMR genomics, and cluster analyses of bacterial, plasmid and phage genomes on HPC.', 'Gıda kaynaklı patojenlerin (Salmonella, STEC) genomik sürveyansı, karşılaştırmalı AMR genomiği; HPC üzerinde bakteri, plazmid ve faj genomlarının küme analizleri.'] },
    { when: ['Jul 2025 –', 'Temmuz 2025 –'],
      role: ['National Professional Officer, Laboratories', 'Ulusal Uzman, Laboratuvarlar'],
      org: ['World Health Organization, Türkiye', 'Dünya Sağlık Örgütü, Türkiye'],
      what: ['Technical support to public health laboratories in Türkiye. The work centred on building sequencing and bioinformatics capacity: setting up analysis workflows, training laboratory staff and improving the quality of the genomic data used in surveillance. I followed on from my earlier role as bioinformatics specialist in the same office, with a wider remit across laboratory services.',
             'Türkiye\'deki halk sağlığı laboratuvarlarına teknik destek. İşin merkezinde dizileme ve biyoinformatik kapasitesinin kurulması vardı: analiz iş akışlarının oluşturulması, laboratuvar personelinin eğitimi ve sürveyansta kullanılan genomik verinin kalitesinin artırılması. Aynı ofisteki biyoinformatik uzmanlığı görevimin devamı olarak, laboratuvar hizmetlerinin geneline yayılan daha geniş bir sorumluluk aldım.'] },
    { when: ['Jan 2025 –', 'Ocak 2025 –'],
      role: ['Scientific researcher', 'Bilimsel araştırmacı'],
      org: ['Ankara University, Faculty of Veterinary Medicine, Department of Microbiology', 'Ankara Üniversitesi, Veteriner Fakültesi, Mikrobiyoloji Anabilim Dalı'],
      what: ['I carry the bioinformatics of the department\'s funded projects: ESKAPE-E bacteria in wild animals, the milk microbiome in subclinical mastitis and hybrid Escherichia coli pathotypes. That means whole-genome assembly, typing, antimicrobial resistance and virulence profiling, and phylogenetic analysis of bacterial isolates. I also characterise the genomes of bacteriophages isolated in the department.',
             'Anabilim dalının destekli projelerinin biyoinformatik ayağını yürütüyorum: yaban hayvanlarında ESKAPE-E bakterileri, subklinik mastitiste süt mikrobiyomu ve hibrit Escherichia coli patotipleri. Bu, bakteri izolatlarında tüm genom birleştirme, tiplendirme, antimikrobiyal direnç ve virülans profillemesi ile filogenetik analiz demek. Ayrıca anabilim dalında izole edilen bakteriyofajların genomlarını karakterize ediyorum.'] },
    { when: ['Aug 2023 –', 'Ağustos 2023 –'],
      role: ['Co-chair, Bioinformatics Pipelines and Data Visualization working group', 'Eş başkan, Biyoinformatik İş Akışları ve Veri Görselleştirme çalışma grubu'],
      org: ['PHA4GE, Public Health Alliance for Genomic Epidemiology', '[[PHA4GE, Public Health Alliance for Genomic Epidemiology]]'],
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
  var en = function (s) { return esc(s).replace(/\[\[(.+?)\]\]/g, '<span lang="en">$1</span>'); }; // keeps English names out of Turkish upper-casing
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
         '</defs>';

    // scale ring
    s += '<g stroke="rgba(255,255,255,.45)">';
    for (a = 0; a < 360; a += 5) {
      var long = a % 30 === 0;
      s += '<path d="M' + pt(long ? 258 : 263, a) + 'L' + pt(270, a) + '" stroke-width="' + (long ? 1.6 : 1) + '"/>';
    }
    s += '</g><circle cx="300" cy="300" r="270" fill="none" stroke="rgba(255,255,255,.45)"/>';

    // small CDS on both strands
    var cds = '', pos = 0, keys = ['a', 'c', 'g', 't'];
    while (pos < 356) {
      var len = 3 + rand() * 12, fwd = rand() > 0.42, pick = rand();
      var stroke = pick < 0.55 ? 'rgba(255,255,255,.28)' : col(keys[Math.floor(rand() * 4)]);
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
      skew += '<path d="M' + pt(124, i * 2) + 'L' + pt(124 + h, i * 2) + '" stroke="' + (h >= 0 ? '#fff' : 'rgba(255,255,255,.5)') + '"/>';
    }
    s += '<g class="spin rev" stroke-width="1.8" stroke-opacity=".8">' + skew + '</g>';
    s += '<circle cx="300" cy="300" r="124" fill="none" stroke="rgba(255,255,255,.45)" stroke-width=".8"/>';

    // portrait at the origin
    s += '<image href="images/portrait.jpg" x="208" y="208" width="184" height="184" clip-path="url(#face)" preserveAspectRatio="xMidYMid slice"/>';
    s += '<circle cx="300" cy="300" r="92" fill="none" stroke="#fff" stroke-width="1"/>';

    // six genes = six sections
    var span = 360 / GENES.length, gap = 5, r1 = 198, r2 = 244, rm = (r1 + r2) / 2, head = 7;
    GENES.forEach(function (g, n) {
      var a0 = n * span - span / 2 + gap / 2, a1 = a0 + span - gap, mid = (a0 + a1) / 2;
      var body = 'M' + pt(r2, a0) + 'A' + r2 + ' ' + r2 + ' 0 0 1 ' + pt(r2, a1 - head) +
                 'L' + pt(rm, a1) + 'L' + pt(r1, a1 - head) +
                 'A' + r1 + ' ' + r1 + ' 0 0 0 ' + pt(r1, a0) + 'Z';
      var upright = Math.cos(mid * Math.PI / 180) >= -0.01;
      var tp = upright ? arc(rm - 6, a0, a1) : arc(rm + 6, a1, a0);
      s += '<a class="gene" href="#' + g[0] + '">' +
           '<path d="' + body + '" fill="' + col(g[2]) + '" stroke="' + col(g[2]) + '"/>' +
           '<path id="tp' + n + '" d="' + tp + '" fill="none"/>' +
           '<text text-anchor="middle"><textPath href="#tp' + n + '" startOffset="50%" data-gene="' + n + '">' + esc(L(g[1])) + '</textPath></text></a>';
    });

    $('genome').innerHTML = s;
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
        '<div class="body"><h3>' + en(L(x.role)).replace(/<\/?span[^>]*>/g, '') + '</h3><p class="org">' + en(L(x.org)) + '</p>' +
        (x.what ? '<p class="what">' + esc(L(x.what)) + '</p>' : '') + '</div></li>';
    }).join('');

    $('pubs').innerHTML = PUBS.map(function (p) {
      var url = p.d ? 'https://doi.org/' + p.d : '';
      var title = url ? '<a href="' + url + '" target="_blank" rel="noopener">' + p.t + '</a>' : p.t;
      return '<li><span class="yr">' + p.y + '</span><div><h3>' + title + '</h3>' +
        '<p class="au">' + esc(p.a).replace('Ünal G', '<b>Ünal G</b>') + '</p>' +
        '<p class="jr"><i>' + esc(p.j) + '</i>' + (p.v ? ', ' + p.v : '') + '</p></div>' + (url ? '<a class="go" href="' + url + '" target="_blank" rel="noopener">' + (lang === 'tr' ? 'Oku' : 'Read') + '</a>' : '<span></span>') + '</li>';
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

  /* --------------------------------------------- 3D phage, reveals, tilt */
  var hueTarget = 188;
  function phage() { // wireframe bacteriophage, the animal I spend my days with
    var cv = $('phage'), ctx = cv.getContext('2d'), W, H, dpr, px = 0, py = 0, tx = 0, ty = 0, hue = 188, r = rng(42);
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var seg = [], pts = [], dust = [], proj = [], running = false, i, j, k, phi = (1 + Math.sqrt(5)) / 2;

    // head: elongated icosahedron
    var raw = [], HY = -1.55, HR = 0.78;
    [[0, 1, phi], [1, phi, 0], [phi, 0, 1]].forEach(function (v) {
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (sg) {
        var q = v.slice(), n = 0; for (var m = 0; m < 3; m++) if (q[m] !== 0) q[m] *= sg[n++];
        raw.push(q);
      });
    });
    var head = raw.map(function (v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l * HR, v[1] / l * HR * 1.32 + HY, v[2] / l * HR]; });
    for (i = 0; i < 12; i++) for (j = i + 1; j < 12; j++) {
      var d = Math.hypot(raw[i][0] - raw[j][0], raw[i][1] - raw[j][1], raw[i][2] - raw[j][2]);
      if (Math.abs(d - 2) < 0.01) seg.push([head[i], head[j], 1]);
    }
    head.forEach(function (v) { pts.push(v); });
    // packed genome inside the capsid
    var prev = null;
    for (i = 0; i < 90; i++) {
      var a = i * 0.71, yy = (i / 89 - 0.5) * 1.45, rr = 0.46 * Math.sqrt(1 - Math.pow(yy / 0.8, 2) * 0.7) * (0.6 + 0.4 * r());
      var g = [Math.cos(a) * rr, yy + HY, Math.sin(a) * rr];
      if (prev) seg.push([prev, g, 0.35]); prev = g;
    }
    // collar, tail sheath, baseplate
    var top = HY + HR * 1.32, bot = top + 2.05;
    function ring(y, rad, n, w, rot) { var o = []; for (var q = 0; q < n; q++) { var t = q / n * 6.2832 + (rot || 0); o.push([Math.cos(t) * rad, y, Math.sin(t) * rad]); } for (q = 0; q < n; q++) seg.push([o[q], o[(q + 1) % n], w]); return o; }
    ring(top + 0.04, 0.34, 12, 0.8);
    var last = null;
    for (k = 0; k <= 12; k++) { var cur = ring(top + 0.12 + k * (bot - top - 0.12) / 12, 0.2, 6, 0.55, k * 0.26); if (last) for (j = 0; j < 6; j++) seg.push([last[j], cur[j], 0.55]); last = cur; }
    var plate = ring(bot + 0.05, 0.46, 6, 1);
    plate.forEach(function (v) { pts.push(v); });
    // six long tail fibres with a knee, six short spikes
    plate.forEach(function (v) {
      var t = Math.atan2(v[2], v[0]), knee = [Math.cos(t) * 1.35, bot - 0.75, Math.sin(t) * 1.35], foot = [Math.cos(t) * 1.95, bot + 0.95, Math.sin(t) * 1.95];
      seg.push([v, knee, 1], [knee, foot, 1], [v, [v[0] * 0.8, bot + 0.4, v[2] * 0.8], 0.6]);
      pts.push(knee, foot);
    });
    for (i = 0; i < 60; i++) dust.push([(r() - 0.5) * 9, (r() - 0.5) * 9, (r() - 0.5) * 6, r()]);

    function size() { dpr = Math.min(1.5, window.devicePixelRatio || 1); W = window.innerWidth; H = window.innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function frame(ms) {
      var sy = window.scrollY, wide = W > 1280, p = Math.min(1, sy / (H * 0.85)), e = p * p * (3 - 2 * p);
      px += (tx - px) * 0.05; py += (ty - py) * 0.05;
      hue += (hueTarget - hue) * 0.05;
      var ry = (still ? 0.6 : ms * 0.00022) + sy * 0.0028 + px * 0.6, rx = 0.22 + py * 0.3 + Math.sin(sy * 0.0012) * 0.12;
      var cx = W * (wide ? 0.5 + 0.34 * e : 0.5), cy = H * (wide ? 0.5 : 0.47 + 0.03 * e), S = Math.min(W, H) * (wide ? 0.165 : 0.15 + 0.05 * e), f = 7;
      var cyR = Math.cos(ry), syR = Math.sin(ry), cxR = Math.cos(rx), sxR = Math.sin(rx);
      function P(v) {
        var x = v[0] * cyR - v[2] * syR, z = v[0] * syR + v[2] * cyR, y = v[1] * cxR - z * sxR; z = v[1] * sxR + z * cxR;
        var s = f / (f + z); return [cx + x * S * s, cy + (y + 0.25) * S * s, z, s];
      }
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      dust.forEach(function (d0) {
        var q = P([d0[0], ((d0[1] - sy * 0.002 + (still ? 0 : ms * 0.00004) * (0.4 + d0[3])) % 9 + 13.5) % 9 - 4.5, d0[2]]);
        ctx.globalAlpha = 0.25 + 0.4 * d0[3]; ctx.fillStyle = 'hsl(' + Math.round(hue + 60 * d0[3]) + ' 90% 75%)';
        ctx.beginPath(); ctx.arc(q[0], q[1], 0.8 + 1.4 * d0[3] * q[3], 0, 6.2832); ctx.fill();
      });
      var fade = wide ? 1 : 1 - 0.84 * e, n, sg, a0, a1, q;
      // project once, then two cheap passes: a wide faint stroke for the glow, a thin bright one on top
      for (n = 0; n < seg.length; n++) {
        sg = seg[n]; a0 = P(sg[0]); a1 = P(sg[1]);
        var depth = 1 - ((a0[2] + a1[2]) / 2 + 2) / 4;
        proj[n] = [a0[0], a0[1], a1[0], a1[1], Math.max(0.08, Math.min(1, 0.25 + 0.75 * depth)) * sg[2] * fade, (0.7 + 1.5 * depth) * (sg[2] > 0.9 ? 1 : 0.7), 'hsl(' + Math.round(hue + (sg[0][1] + 2.4) * 22) + ' 95% 66%)', sg[2] > 0.5];
      }
      for (var pass = 0; pass < 2; pass++) for (n = 0; n < proj.length; n++) {
        q = proj[n]; if (!pass && !q[7]) continue;
        ctx.globalAlpha = pass ? q[4] : q[4] * 0.16; ctx.lineWidth = pass ? q[5] : q[5] * 5; ctx.strokeStyle = q[6];
        ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[2], q[3]); ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      for (n = 0; n < pts.length; n++) {
        q = P(pts[n]); ctx.globalAlpha = 0.25 * fade; ctx.beginPath(); ctx.arc(q[0], q[1], 6 * q[3], 0, 6.2832); ctx.fill();
        ctx.globalAlpha = fade; ctx.beginPath(); ctx.arc(q[0], q[1], 2.2 * q[3], 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      running = !still && !document.hidden;
      if (running) requestAnimationFrame(frame);
    }
    size(); window.addEventListener('resize', function () { size(); if (still) frame(0); });
    window.addEventListener('pointermove', function (ev) { tx = ev.clientX / W - 0.5; ty = ev.clientY / H - 0.5; });
    if (still) { frame(0); window.addEventListener('scroll', function () { frame(0); }, { passive: true }); }
    else requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', function () { if (!still && !document.hidden && !running) requestAnimationFrame(frame); });
  }

  var revealer = null;
  function watchReveals() { // content rises into place once, when it first enters the viewport
    if (!('IntersectionObserver' in window)) return;
    if (!revealer) revealer = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); revealer.unobserve(e.target); } });
    }, { rootMargin: '0px 0px 12% 0px' }); // starts just below the fold, so nothing is ever read half-faded
    document.querySelectorAll('.sec > h2, .foot > h2, .prose p, .side, .timeline li, .pubs li, .grant, .repo, .vwrap, .mailrow').forEach(function (el, i) {
      if (el.classList.contains('rv')) return;
      el.classList.add('rv'); el.style.transitionDelay = (i % 3) * 40 + 'ms'; revealer.observe(el);
    });
  }
  function tilt() { // cards lean toward the pointer
    $('soft').addEventListener('pointermove', function (e) {
      var c = e.target.closest('.repo'); if (!c) return;
      var b = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - b.left) + 'px'); c.style.setProperty('--my', (e.clientY - b.top) + 'px');
      c.style.setProperty('--ry', ((e.clientX - b.left) / b.width - 0.5) * 10 + 'deg');
      c.style.setProperty('--rx', (0.5 - (e.clientY - b.top) / b.height) * 8 + 'deg');
    });
    $('soft').addEventListener('pointerout', function (e) {
      var c = e.target.closest('.repo'); if (c && !c.contains(e.relatedTarget)) { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); }
    });
  }

  /* ------------------------------------------- marquee, clock, progress */
  function fillMarquee() {
    var one = TAGS.map(function (t) { return '<span>' + esc(L(t[0])) + '</span>'; }).join('');
    $('marquee').innerHTML = one + one;
  }
  function tick() {
    [['clock', 'Europe/Copenhagen'], ['clock2', 'Europe/Istanbul']].forEach(function (c) {
      try {
        $(c[0]).textContent = new Intl.DateTimeFormat('en-GB', { timeZone: c[1], hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
      } catch (e) { $(c[0]).textContent = ''; }
    });
  }
  function progress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(100, Math.round(window.scrollY / max * 100)) : 0;
    $('progbar').style.transform = 'scaleX(' + p / 100 + ')';
  }
  function intro() { // one short loading sequence, first visit of the session only
    var box = $('loader'), seen = false;
    try { seen = sessionStorage.getItem('gu-intro'); sessionStorage.setItem('gu-intro', '1'); } catch (e) {}
    if (seen || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { box.remove(); return; }
    var words = ['Hello', 'Merhaba', 'Hej', 'Gültekin Ünal'], bases = 'ATGC', n = 0, r = rng(3);
    var t = setInterval(function () {
      n += 4;
      $('lpct').textContent = Math.min(100, n);
      $('lword').textContent = words[Math.min(words.length - 1, Math.floor(n / 26))];
      var q = ''; for (var i = 0; i < 18; i++) q += bases[Math.floor(r() * 4)];
      $('lseq').textContent = q;
      if (n >= 100) { clearInterval(t); box.classList.add('out'); setTimeout(function () { box.remove(); }, 700); }
    }, 45);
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
    fillMarquee();
    watchReveals();
  }

  /* ----------------------------------------------------------------- init */
  var saved = null;
  try { saved = localStorage.getItem('gu-lang'); } catch (e) {}
  lang = saved || ((navigator.language || '').toLowerCase().indexOf('tr') === 0 ? 'tr' : 'en');

  setLang(lang);
  showPoster(vCurrent);
  $('year').textContent = new Date().getFullYear();
  phage(); tilt(); intro(); tick(); setInterval(tick, 20000); progress();
  window.addEventListener('scroll', progress, { passive: true });
  $('copy').addEventListener('click', function () {
    var b = this, done = function () { b.textContent = '\u2713'; setTimeout(function () { b.textContent = lang === 'tr' ? 'Kopyala' : 'Copy'; }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText('gultekinnunal@gmail.com').then(done, function () {}); 
  });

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
  if ('IntersectionObserver' in window) {
    var links = {}, HUES = { about: 188, experience: 262, publications: 322, projects: 150, software: 205, videos: 18, contact: 188 };
    document.querySelectorAll('#nav a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en2) {
        if (!en2.isIntersecting) return;
        Object.keys(links).forEach(function (k) { links[k].classList.toggle('on', k === en2.target.id); });
        hueTarget = HUES[en2.target.id] || 188;
        document.documentElement.style.setProperty('--h', hueTarget);
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    Object.keys(links).forEach(function (k) { var el = $(k); if (el) io.observe(el); });
    io.observe(document.querySelector('.hero')); // back at the top: no section is current
  }

})();
