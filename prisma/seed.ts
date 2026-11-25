import { PrismaClient, ArticleFormat, ArticleStatus, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { calculateReadingTime, calculateWordCount } from '../src/lib/helpers';

const prisma = new PrismaClient();

const DEMO_DISCLAIMER = `<hr /><p class="text-sm text-charcoal-400 italic"><strong>[DEMONSTRATION CONTENT]</strong> This article is sample editorial material created to demonstrate The Policy Notebook's publication platform. It does not represent actual published journalism or real-world institutional reporting.</p>`;

async function main() {
  console.log('Seeding The Policy Notebook database with demonstration content...');

  // Clean existing records in foreign-key-safe order
  await prisma.auditLog.deleteMany();
  await prisma.articleComment.deleteMany();
  await prisma.articleLike.deleteMany();
  await prisma.editorialReview.deleteMany();
  await prisma.articleImage.deleteMany();
  await prisma.articleReference.deleteMany();
  await prisma.articleTag.deleteMany();
  await prisma.article.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.category.deleteMany();
  await prisma.author.deleteMany();
  await prisma.user.deleteMany();
  await prisma.newsletterSubscriber.deleteMany();
  await prisma.mediaAsset.deleteMany();

  // â”€â”€â”€ Users & Authors â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const adminPassword = process.env.ADMIN_PASSWORD || 'PolicyNotebookAdmin2024!';
  const adminHash = await bcrypt.hash(adminPassword, 12);
  const authorHash = await bcrypt.hash('PolicyNotebookAuthor2024!', 12);

  const adminUser = await prisma.user.create({
    data: {
      email: process.env.ADMIN_EMAIL || 'admin@thepolicynotebook.in',
      passwordHash: adminHash,
      role: UserRole.ADMIN,
      isActive: true,
      author: {
        create: {
          name: 'Arjun Mehta',
          slug: 'arjun-mehta',
          designation: 'Founding Editor & Policy Analyst (Demo Profile)',
          shortBio:
            'Covers Indian fiscal federalism, constitutional institutions, and public administration.',
          bio: 'Arjun Mehta is the fictional Founding Editor profile for The Policy Notebook demonstration platform. His demonstration portfolio focuses on centre-state fiscal architecture, legislative oversight, and administrative capacity across Indian states.',
          avatarUrl:
            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
          twitter: 'https://twitter.com/thepolicynotebook',
          linkedin: 'https://linkedin.com',
          isActive: true,
        },
      },
    },
    include: { author: true },
  });

  const kavitaUser = await prisma.user.create({
    data: {
      email: 'kavita@thepolicynotebook.in',
      passwordHash: authorHash,
      role: UserRole.EDITOR,
      isActive: true,
      author: {
        create: {
          name: 'Dr. Kavita Deshmukh',
          slug: 'kavita-deshmukh',
          designation: 'Senior Fellow, Macroeconomy & Industrial Policy (Demo Profile)',
          shortBio:
            'Researches manufacturing incentives, semiconductor supply chains, and green transition finance.',
          bio: 'Dr. Kavita Deshmukh is a demonstration senior research profile covering industrial strategy, trade competitiveness, and energy transition policy in emerging Asian economies.',
          avatarUrl:
            'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
          linkedin: 'https://linkedin.com',
          isActive: true,
        },
      },
    },
    include: { author: true },
  });

  const vikramUser = await prisma.user.create({
    data: {
      email: 'vikram@thepolicynotebook.in',
      passwordHash: authorHash,
      role: UserRole.AUTHOR,
      isActive: true,
      author: {
        create: {
          name: 'Vikramaditya Rao',
          slug: 'vikramaditya-rao',
          designation: 'Strategic Affairs & Geopolitics Editor (Demo Profile)',
          shortBio:
            'Writes on Indo-Pacific maritime security, multilateral coalitions, and Indian foreign policy.',
          bio: 'Vikramaditya Rao is a demonstration contributor profile analyzing maritime diplomacy, great-power competition in the Indo-Pacific, and Indiaâ€™s regional partnerships.',
          avatarUrl:
            'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
          twitter: 'https://twitter.com',
          isActive: true,
        },
      },
    },
    include: { author: true },
  });

  const meeraUser = await prisma.user.create({
    data: {
      email: 'meera@thepolicynotebook.in',
      passwordHash: authorHash,
      role: UserRole.AUTHOR,
      isActive: true,
      author: {
        create: {
          name: 'Meera Subramanian',
          slug: 'meera-subramanian',
          designation: 'Technology Policy & Urban Governance Writer (Demo Profile)',
          shortBio:
            'Examines data protection law, AI governance, and municipal institutional reform.',
          bio: 'Meera Subramanian is a demonstration author profile focusing on digital public infrastructure, statutory privacy frameworks, and urban governance institutions in India.',
          avatarUrl:
            'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
          linkedin: 'https://linkedin.com',
          isActive: true,
        },
      },
    },
    include: { author: true },
  });

  // â”€â”€â”€ Categories â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const categoryDefinitions = [
    {
      name: 'Governance',
      slug: 'governance',
      description: 'Constitutional institutions, public administration, federalism, and state capacity.',
      color: '#1a3a5c',
      sortOrder: 1,
    },
    {
      name: 'Public Policy',
      slug: 'public-policy',
      description: 'Evidence-based evaluation of welfare delivery, urban reform, health, and education.',
      color: '#1a3a5c',
      sortOrder: 2,
    },
    {
      name: 'Economy',
      slug: 'economy',
      description: 'Fiscal architecture, industrial policy, trade, labour markets, and energy transition.',
      color: '#155e75',
      sortOrder: 3,
    },
    {
      name: 'International Relations',
      slug: 'international-relations',
      description: 'Bilateral diplomacy, multilateral institutions, and Indiaâ€™s external engagements.',
      color: '#1e3a8a',
      sortOrder: 4,
    },
    {
      name: 'Geopolitics',
      slug: 'geopolitics',
      description: 'Indo-Pacific strategy, maritime security, defense posture, and shifting global alignments.',
      color: '#8b1a2b',
      sortOrder: 5,
    },
    {
      name: 'Technology & Society',
      slug: 'technology-society',
      description: 'Data protection, AI regulation, digital public infrastructure, and platform governance.',
      color: '#1f4e5f',
      sortOrder: 6,
    },
    {
      name: 'Opinion',
      slug: 'opinion',
      description: 'Reasoned arguments, policy debates, and expert perspectives on public questions.',
      color: '#8b1a2b',
      sortOrder: 7,
    },
    {
      name: 'Explainers',
      slug: 'explainers',
      description: 'Structured, accessible primers on complex statutory, economic, and diplomatic topics.',
      color: '#92400e',
      sortOrder: 8,
    },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoryDefinitions) {
    const created = await prisma.category.create({ data: cat });
    categories[cat.slug] = created.id;
  }

  // â”€â”€â”€ Tags â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const tagNames = [
    'Parliament',
    'Constitution',
    'Fiscal Policy',
    'Trade',
    'ASEAN',
    'Digital India',
    'AI Regulation',
    'Climate',
    'Healthcare',
    'Education',
    'Defence',
    'Federalism',
    'Judiciary',
    'Urban Planning',
    'Semiconductors',
    'Energy Policy',
    'Foreign Policy',
    'Data Privacy',
  ];

  const tags: Record<string, string> = {};
  for (const name of tagNames) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const created = await prisma.tag.create({ data: { name, slug } });
    tags[slug] = created.id;
  }

  // â”€â”€â”€ Articles (Realistic Demonstration Content) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const articlesData = [
    {
      title:
        "India's Fiscal Federalism at a Crossroads: The Sixteenth Finance Commission and the Future of Centre-State Relations",
      subtitle:
        'As vertical and horizontal devolution formulas come under scrutiny, reconciling growth incentives with regional equity will test Indiaâ€™s cooperative federalism.',
      slug: 'indias-fiscal-federalism-sixteenth-finance-commission',
      format: ArticleFormat.ANALYSIS,
      categoryId: categories['governance'],
      authorId: adminUser.author!.id,
      featuredImage:
        'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1200&q=80',
      imageCaption: 'New Delhi parliamentary precinct. Demonstration illustrative photograph.',
      isFeatured: true,
      isTrending: true,
      publishedAt: daysAgo(2),
      tagSlugs: ['federalism', 'fiscal-policy', 'constitution', 'parliament'],
      excerpt:
        'With states bearing the bulk of social and physical capital expenditure while cesses shrink the divisible tax pool, the Sixteenth Finance Commission faces difficult trade-offs.',
      content: `
        <h2>Background: Shifting Fiscal Architecture</h2>
        <p>Indiaâ€™s federal compact rests on an asymmetric fiscal bargain. While the Constitution assigns the most buoyant direct and indirect tax bases predominantly to the Union government, state governments bear primary responsibility for public health, school education, policing, irrigation, and urban infrastructure.</p>
        <p>Over the past decade, two structural shifts have altered this balance. First, the introduction of the Goods and Services Tax (GST) in 2017 subsumed major state levies into a harmonised national consumption tax, trading sub-national fiscal autonomy for market integration. Second, the Union governmentâ€™s growing reliance on non-shareable cesses and surcharges has narrowed the effective divisible pool recommended by successive Finance Commissions.<sup><a href="#ref-1" class="footnote-ref">[1]</a></sup></p>

        <div data-chart="true" data-chart-type="bar" data-chart-title="Illustrative Demonstration: Divisible Pool vs. Cess & Surcharge Share (% of Gross Tax Revenue)" data-chart-unit="%" data-chart-source="Illustrative demonstration dataset â€” not official Union Budget figures" data-chart-data='[{"label":"FY 2015","value":88},{"label":"FY 2018","value":85},{"label":"FY 2021","value":80},{"label":"FY 2024","value":79}]'></div>

        <h2>Latest Developments: The Mandate Ahead</h2>
        <p>The Sixteenth Finance Commission, tasked with recommending tax-sharing formulas for the five-year cycle beginning April 2026, enters an environment marked by widening inter-state divergence. Industrialised southern and western states argue that the shift from the 1971 population baseline to 2011 Census weights penalised states that achieved demographic stabilisation earlier.</p>
        <blockquote>"Horizontal equity cannot come at the cost of eroding institutional trust among net fiscal contributors; the formula must reward governance outcomes alongside fiscal capacity."</blockquote>
        <p>Meanwhile, populous northern and eastern states contend that per-capita public spending remains far below the national average, making equalisation transfers indispensable for human capital convergence.</p>

        <h2>Key Stakeholders and Institutional Friction</h2>
        <table>
          <thead>
            <tr>
              <th>Stakeholder Group</th>
              <th>Primary Fiscal Concern</th>
              <th>Proposed Reform Direction</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Southern &amp; Western States</td>
              <td>Weightage of population vs. tax effort</td>
              <td>Higher weight for GDP contribution &amp; demographic performance</td>
            </tr>
            <tr>
              <td>Eastern &amp; Northern States</td>
              <td>Per-capita infrastructure &amp; health deficits</td>
              <td>Preservation of income-distance equalisation criteria</td>
            </tr>
            <tr>
              <td>Union Finance Ministry</td>
              <td>Sovereign debt glide path &amp; defence outlays</td>
              <td>Conditioned grants tied to state-level fiscal consolidation</td>
            </tr>
            <tr>
              <td>Urban Local Bodies</td>
              <td>Unfunded municipal mandates</td>
              <td>Predictable tied-untied third-tier grant flows</td>
            </tr>
          </tbody>
        </table>

        <h2>Policy Implications</h2>
        <p>Three institutional reforms could strengthen the durability of the Commissionâ€™s award. First, capping cesses and surcharges or bringing persistent levies inside the divisible pool would restore transparency to vertical devolution.<sup><a href="#ref-2" class="footnote-ref">[2]</a></sup> Second, creating a dedicated climate-resilience grant window would acknowledge acute sub-national exposure to heatwaves and coastal flooding. Third, linking third-tier municipal transfers to verified property tax modernisation would anchor fiscal federalism at the city level.</p>
        ${DEMO_DISCLAIMER}
      `,
      references: [
        {
          title: 'Constitutional Provisions on Finance Commission (Article 280) â€” Background Note (Demo Citation)',
          source: 'Indian Constitutional Law Archive',
          url: 'https://legislative.gov.in',
        },
        {
          title: 'Sub-national Fiscal Trends and the Divisible Pool in India (Demo Citation)',
          source: 'Policy Research Working Paper Series',
          url: 'https://fincomindia.nic.in',
        },
      ],
    },
    {
      title: 'The Semiconductor Ambition: Can India Build a Chip Fabrication Ecosystem?',
      subtitle:
        'Assessing capital intensity, talent pipelines, water-energy infrastructure, and supply-chain realism in Indiaâ€™s semiconductor mission.',
      slug: 'semiconductor-ambition-india-chip-fabrication-ecosystem',
      format: ArticleFormat.RESEARCH,
      categoryId: categories['economy'],
      authorId: kavitaUser.author!.id,
      featuredImage:
        'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
      imageCaption: 'Precision electronics cleanroom hardware. Demonstration illustrative photograph.',
      isFeatured: false,
      isTrending: true,
      publishedAt: daysAgo(5),
      tagSlugs: ['semiconductors', 'trade', 'fiscal-policy'],
      abstract:
        'This demonstration research paper evaluates whether fiscal capital subsidies alone can anchor commercially viable semiconductor fabrication and assembly facilities in India over a ten-year horizon, highlighting utility reliability and chemical supply-chain bottlenecks.',
      researchQuestion:
        'Under what infrastructure, supplier-ecosystem, and talent conditions can state-subsidised semiconductor fabs in India transition from assembly nodes to sustainable mature-node manufacturing?',
      methodology:
        'Comparative industrial policy assessment drawing on East Asian fab clusters (Taiwan, South Korea, Singapore), capital-expenditure breakdown analysis across mature nodes (28nmâ€“65nm), and review of domestic electronics import-dependence indicators.',
      policyImplications:
        'Incentive design should pair capital expenditure subsidies with ultra-pure water corridors, power-quality guarantees, customs fast-tracks for specialty gases, and university cleanroom curricula.',
      excerpt:
        'Fiscal subsidies have catalysed initial assembly and fab proposals, yet long-term competitiveness hinges on chemical logistics, uninterrupted ultra-pure utilities, and specialised process engineering talent.',
      content: `
        <h2>1. Background and Strategic Rationale</h2>
        <p>Semiconductors sit at the intersection of industrial competitiveness and geopolitical resilience. While India accounts for a substantial share of global chip design engineering through multinational R&amp;D centres in Bengaluru, Hyderabad, and Noida, physical wafer fabrication and Outsourced Semiconductor Assembly and Test (OSAT) capacity have historically remained negligible.</p>
        <p>To bridge this gap, India launched a multi-billion-dollar fiscal incentive framework offering up to 50 percent capital expenditure support for approved fabs and compound semiconductor units, supplemented by state-level land and utility packages.<sup><a href="#ref-1" class="footnote-ref">[1]</a></sup></p>

        <div data-chart="true" data-chart-type="bar" data-chart-title="Illustrative Cost Breakdown of a Mature-Node Wafer Fab (% of Total Capex)" data-chart-unit="%" data-chart-source="Illustrative demonstration model based on industry capex structures" data-chart-data='[{"label":"Lithography & Etch Tools","value":64},{"label":"Cleanroom & Facilities","value":22},{"label":"Sub-fab Utilities & Water","value":9},{"label":"Automation & Software","value":5}]'></div>

        <h2>2. Evidence and Findings</h2>
        <p>Our comparative analysis reveals three decisive operational constraints beyond upfront capital grants:</p>
        <ul>
          <li><strong>Utility Precision:</strong> Even millisecond voltage sags can ruin silicon batches mid-cycle. Mature fabs require dual-grid redundancy alongside dedicated water recycling capable of achieving sub-parts-per-trillion purity.</li>
          <li><strong>Ancillary Chemical Ecosystem:</strong> Over 300 ultra-pure specialty gases, photoresists, and slurries must arrive within strict shelf-life tolerances, favouring clustered industrial parks near deepwater ports or cargo hubs.</li>
          <li><strong>Mature-Node Focus:</strong> Targeting 28nm to 65nm nodes aligns realistically with domestic demand in automotive electronics, power management, telecom hardware, and defence systems rather than chasing sub-3nm leading-edge lithography prematurely.<sup><a href="#ref-2" class="footnote-ref">[2]</a></sup></li>
        </ul>

        <h2>3. Analysis: Avoiding Subsidy Lock-In</h2>
        <p>Global precedent demonstrates that semiconductor manufacturing is an ecosystem game rather than a single-factory project. Without anchor demand from domestic electronics OEMs and seamless customs clearance for precursor materials, subsidised facilities risk operating below the minimum utilisation threshold of 80â€“85 percent required for unit profitability.</p>

        <h2>4. Conclusion</h2>
        <p>Indiaâ€™s semiconductor strategy will succeed not by replicating every tier of global fabrication immediately, but by sequencing OSAT packaging, compound semiconductors, and mature-node fabs alongside deep investments in process engineering and supplier localisation.</p>
        ${DEMO_DISCLAIMER}
      `,
      references: [
        {
          title: 'India Semiconductor Mission Framework & Policy Overview (Demo Citation)',
          source: 'Ministry of Electronics & IT Policy Compendium',
          url: 'https://ism.gov.in',
        },
        {
          title: 'Global Semiconductor Supply Chain Resilience & Mature Node Economics (Demo Citation)',
          source: 'International Trade & Technology Review',
          url: 'https://oecd.org',
        },
      ],
    },
    {
      title: 'Explained: What Is the Uniform Civil Code and Why Does It Matter?',
      subtitle:
        'Understanding constitutional origins, personal law diversity, gender justice debates, and federal complexities surrounding Article 44.',
      slug: 'explained-uniform-civil-code-why-it-matters',
      format: ArticleFormat.EXPLAINER,
      categoryId: categories['public-policy'],
      authorId: adminUser.author!.id,
      featuredImage:
        'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80',
      imageCaption: 'Law library volumes and legal reference texts. Demonstration illustrative photograph.',
      isFeatured: false,
      isTrending: false,
      publishedAt: daysAgo(9),
      tagSlugs: ['constitution', 'judiciary', 'parliament'],
      excerpt:
        'A clear breakdown of how personal laws operate in India, what Article 44 of the Constitution envisages, and the legal questions raised by state-level codification.',
      content: `
        <h2>What Happened?</h2>
        <p>Debates over adopting a Uniform Civil Code (UCC)â€”a common set of civil laws governing marriage, divorce, inheritance, adoption, and maintenance across religious communitiesâ€”have returned to the centre of Indian legislative and judicial discourse following recent state-level statutory initiatives.</p>

        <h2>Historical Background</h2>
        <p>During Indiaâ€™s Constituent Assembly debates (1946â€“1949), members diverged sharply on whether uniform civil laws should be an enforceable fundamental right or a guiding principle. Ultimately, the framers placed the UCC under Article 44 in Part IV of the Constitution (Directive Principles of State Policy), stating that the State shall endeavour to secure a uniform civil code throughout India.</p>
        <p>In the 1950s, Parliament codified Hindu personal laws through four landmark Acts covering marriage, succession, minority/guardianship, and adoption/maintenance, while leaving Muslim, Christian, Parsi, and customary tribal laws largely uncodified or separately structured.</p>

        <h2>Why Does It Matter?</h2>
        <p>The debate intersects three fundamental constitutional principles:</p>
        <ul>
          <li><strong>Equality and Gender Justice (Articles 14 &amp; 15):</strong> Reformers argue that several personal law provisions perpetuate unequal inheritance, guardianship, and divorce standards for women.</li>
          <li><strong>Religious and Cultural Autonomy (Articles 25 &amp; 29):</strong> Critics worry that top-down homogenisation could erode minority safeguards and protected customary practices, especially in North-East India under the Sixth Schedule.</li>
          <li><strong>Federal Jurisdiction:</strong> Because "marriage and divorce" and "wills, intestacy and succession" sit on the Concurrent List, both Parliament and state legislatures hold overlapping powersâ€”raising questions of national coherence.</li>
        </ul>

        <h2>Key Facts at a Glance</h2>
        <table>
          <thead>
            <tr>
              <th>Jurisdiction / Statute</th>
              <th>Scope</th>
              <th>Key Distinction</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Special Marriage Act, 1954</td>
              <td>Optional secular civil marriage</td>
              <td>Applies across faiths by voluntary registration</td>
            </tr>
            <tr>
              <td>Goa Civil Code</td>
              <td>State-level common family law</td>
              <td>Retains limited community-specific exceptions</td>
            </tr>
            <tr>
              <td>Sixth Schedule Regions</td>
              <td>Scheduled tribal areas</td>
              <td>Customary laws carry explicit constitutional protection</td>
            </tr>
          </tbody>
        </table>

        <h2>Different Perspectives and Implications</h2>
        <p>Legal scholarsâ€”including the 21st Law Commission in 2018â€”have noted that reform within personal laws to eliminate discriminatory provisions offers an alternative pathway to wholesale replacement. Any national statutory effort will require broad public consultation, careful harmonisation with tribal protections, and rigorous constitutional scrutiny.</p>
        ${DEMO_DISCLAIMER}
      `,
      references: [
        {
          title: 'Constituent Assembly Debates, Vol. VII â€” Article 35 (now Article 44) (Demo Citation)',
          source: 'Parliament Digital Library',
          url: 'https://eparlib.nic.in',
        },
        {
          title: 'Consultation Paper on Reform of Family Law (Demo Citation)',
          source: 'Law Commission of India Archive',
          url: 'https://lawcommissionofindia.nic.in',
        },
      ],
    },
    {
      title: "India's Strategic Calculus in the Indo-Pacific: Navigating Between Washington and Beijing",
      subtitle:
        'How New Delhi balances multi-alignment, border deterrence, and maritime partnerships in a multipolar Asia.',
      slug: 'indias-strategic-calculus-indo-pacific-washington-beijing',
      format: ArticleFormat.ANALYSIS,
      categoryId: categories['international-relations'],
      authorId: vikramUser.author!.id,
      featuredImage:
        'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=1200&q=80',
      imageCaption: 'Global maritime trade routes and diplomatic mapping. Demonstration illustrative photograph.',
      isFeatured: false,
      isTrending: true,
      publishedAt: daysAgo(12),
      tagSlugs: ['foreign-policy', 'defence', 'asean'],
      excerpt:
        'Indiaâ€™s foreign policy has evolved from non-alignment to agile issue-based partnershipsâ€”deepening defence technology ties with the United States while managing complex continental realities with China.',
      content: `
        <h2>Background: From Non-Alignment to Strategic Autonomy</h2>
        <p>For decades, Indian foreign policy emphasised strategic autonomy by avoiding formal treaty alliances. Yet escalating border frictions along the Line of Actual Control (LAC) since 2020, paired with Beijingâ€™s expanding maritime footprint in the Indian Ocean Region, have compelled New Delhi to recalibrate its diplomatic and security posture.</p>

        <h2>Latest Developments</h2>
        <p>Rather than entering rigid alliance blocs, India has deepened pragmatic, domain-specific cooperation across multiple minilateral groupings. High-technology defence co-production, maritime domain awareness sharing, and critical mineral supply partnerships with the United States, Japan, France, and Australia now anchor Indiaâ€™s external security framework.<sup><a href="#ref-1" class="footnote-ref">[1]</a></sup></p>
        <p>At the same time, New Delhi continues to participate in Eurasian forums such as the Shanghai Cooperation Organisation (SCO) and BRICS, signalling to partners in the Global South that its partnerships are additive rather than exclusionary.</p>

        <h2>Stakeholders and Strategic Trade-Offs</h2>
        <ul>
          <li><strong>Washington &amp; Partners:</strong> Seek deeper interoperability and supply-chain diversification away from China, while occasionally diverging on sanctions and energy trade.</li>
          <li><strong>ASEAN Capitals:</strong> Welcome Indiaâ€™s presence as a stabilising maritime actor without forcing binary choices between major powers.</li>
          <li><strong>New Delhi:</strong> Prioritises continental deterrence in the Himalayas alongside naval modernisation in the Indian Ocean, constrained by domestic fiscal priorities.</li>
        </ul>

        <h2>Implications</h2>
        <p>Indiaâ€™s balancing act remains durable as long as its domestic economic growth sustains defence modernisation and technological self-reliance. Over the medium term, managing simultaneous maritime outreach and continental border stability will define the credibility of New Delhiâ€™s Indo-Pacific diplomacy.</p>
        ${DEMO_DISCLAIMER}
      `,
      references: [
        {
          title: 'Indo-Pacific Oceans Initiative Policy Brief (Demo Citation)',
          source: 'Ministry of External Affairs Public Records',
          url: 'https://mea.gov.in',
        },
      ],
    },
    {
      title: 'The Digital Personal Data Protection Act: Implementation Challenges and Global Comparisons',
      subtitle:
        'Examining consent architecture, state exemptions, and institutional independence under Indiaâ€™s statutory privacy regime.',
      slug: 'digital-personal-data-protection-act-implementation-challenges',
      format: ArticleFormat.RESEARCH,
      categoryId: categories['technology-society'],
      authorId: meeraUser.author!.id,
      featuredImage:
        'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80',
      imageCaption: 'Digital infrastructure and cybersecurity networks. Demonstration illustrative photograph.',
      isFeatured: false,
      isTrending: false,
      publishedAt: daysAgo(15),
      tagSlugs: ['data-privacy', 'digital-india', 'ai-regulation', 'judiciary'],
      abstract:
        'An empirical and doctrinal comparison of Indiaâ€™s Digital Personal Data Protection Act (DPDPA) against the European GDPR and Singaporeâ€™s PDPA, focusing on Data Protection Board independence, consent fatigue, and cross-border transfer rules.',
      researchQuestion:
        'How effectively do the statutory design and delegated rulemaking powers under the DPDPA protect individual privacy while supporting Indiaâ€™s digital public infrastructure?',
      methodology:
        'Statutory text comparison across three major privacy jurisdictions, coupled with regulatory-design analysis of enforcement bodies and compliance burdens on MSMEs and AI developers.',
      policyImplications:
        'Operational rules should clarify verifiable parental consent mechanisms, narrow broad state processing exemptions through proportionality guidelines, and publish transparent enforcement norms.',
      excerpt:
        'While Indiaâ€™s privacy statute introduces clear consent-notice obligations and steep penalties, subordinate rules and regulatory autonomy will determine its real-world effectiveness.',
      content: `
        <h2>1. Background</h2>
        <p>Following the Supreme Courtâ€™s landmark 2017 judgment in <em>Justice K.S. Puttaswamy (Retd.) v. Union of India</em> affirming privacy as a fundamental right under Article 21, India enacted the Digital Personal Data Protection Act to establish a comprehensive statutory framework for digital personal data.<sup><a href="#ref-1" class="footnote-ref">[1]</a></sup></p>

        <h2>2. Comparative Evidence</h2>
        <table>
          <thead>
            <tr>
              <th>Dimension</th>
              <th>India (DPDPA)</th>
              <th>EU (GDPR)</th>
              <th>Singapore (PDPA)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Legal Basis for Processing</td>
              <td>Consent &amp; specific "legitimate uses"</td>
              <td>Six bases incl. legitimate interest</td>
              <td>Consent &amp; deemed/business improvement</td>
            </tr>
            <tr>
              <td>Cross-Border Transfers</td>
              <td>Permitted unless blacklisted by government</td>
              <td>Adequacy decisions / SCCs</td>
              <td>Comparable protection standard</td>
            </tr>
            <tr>
              <td>Regulatory Body</td>
              <td>Data Protection Board of India</td>
              <td>Independent National DPAs</td>
              <td>PDPC (statutory commission)</td>
            </tr>
          </tbody>
        </table>

        <h2>3. Implementation Challenges</h2>
        <p>Three operational gaps merit careful regulatory attention: first, ensuring the Data Protection Board operates with functional independence in appointments and adjudication; second, balancing verifiable age-gating for minors without mandating intrusive identity checks across the open web; and third, clarifying how publicly available training datasets for Indian-language AI models interact with statutory consent rules.<sup><a href="#ref-2" class="footnote-ref">[2]</a></sup></p>

        <h2>4. Conclusion</h2>
        <p>The success of Indiaâ€™s privacy framework rests less on headline penalties and more on predictable, proportionate subordinate rules that foster citizen trust across public and private digital platforms.</p>
        ${DEMO_DISCLAIMER}
      `,
      references: [
        {
          title: 'Justice K.S. Puttaswamy (Retd.) v. Union of India, (2017) 10 SCC 1 (Demo Citation)',
          source: 'Supreme Court of India Judgments',
          url: 'https://main.sci.gov.in',
        },
        {
          title: 'Comparative Data Governance Frameworks in Asia and Europe (Demo Citation)',
          source: 'Digital Society Policy Monograph',
          url: 'https://meity.gov.in',
        },
      ],
    },
    {
      title: 'Opinion: Why India Needs an Independent Fiscal Council',
      subtitle:
        'Budget credibility, off-budget transparency, and counter-cyclical discipline require an institutional voice outside the executive.',
      slug: 'opinion-why-india-needs-independent-fiscal-council',
      format: ArticleFormat.OPINION,
      categoryId: categories['opinion'],
      authorId: kavitaUser.author!.id,
      featuredImage:
        'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1200&q=80',
      imageCaption: 'Public finance ledger and budget audit tables. Demonstration illustrative photograph.',
      isFeatured: false,
      isTrending: false,
      publishedAt: daysAgo(18),
      tagSlugs: ['fiscal-policy', 'parliament'],
      excerpt:
        'Establishing an autonomous fiscal council reporting to Parliament would strengthen macroeconomic credibility and improve public scrutiny of medium-term debt trajectories.',
      content: `
        <h2>Central Argument</h2>
        <p>Over the past two decades, Indiaâ€™s Fiscal Responsibility and Budget Management (FRBM) framework has repeatedly seen deficit targets deferred during economic shocksâ€”often without structured, independent post-facto analysis presented to Parliament. Creating a statutory Independent Fiscal Council (IFC), as recommended by the Fourteenth Finance Commission and the NK Singh FRBM Review Committee, would anchor fiscal credibility through transparent forecasting.</p>

        <h2>Supporting Evidence</h2>
        <p>Across over thirty OECD and emerging economies, non-partisan fiscal councils evaluate macroeconomic assumptions underlying annual budgets, assess contingent liabilities of state-owned enterprises, and score the medium-term fiscal cost of major legislative announcements. In India, where state-level guarantees and off-budget borrowings have historically obscured consolidated public sector borrowing requirements, independent scoring would empower legislators and bond markets alike.</p>

        <h2>Counterarguments</h2>
        <p>Sceptics warn that an additional fiscal body could duplicate the Comptroller and Auditor General (CAG) or constrain elected governments during crises. Yet the distinction is clear: the CAG conducts retrospective compliance and performance audits, whereas a fiscal council offers real-time, ex-ante macroeconomic projections without exercising veto power over elected representatives.</p>

        <h2>Author's Conclusion</h2>
        <p>Transparency never undermines democratic sovereignty; it sharpens accountability. An independent fiscal council staffed by economists and public finance specialists is overdue if India aims to lower sovereign borrowing costs and sustain long-term infrastructure investment.</p>
        ${DEMO_DISCLAIMER}
      `,
      references: [
        {
          title: 'FRBM Review Committee Report Recommendations on Fiscal Council (Demo Citation)',
          source: 'Ministry of Finance Archive',
        },
      ],
    },
    {
      title: 'The Quad at Five: From Dialogue to Strategic Convergence',
      subtitle:
        'Evaluating maritime surveillance, undersea cables, and critical technology delivery across Australia, India, Japan, and the United States.',
      slug: 'the-quad-at-five-dialogue-to-strategic-convergence',
      format: ArticleFormat.ANALYSIS,
      categoryId: categories['geopolitics'],
      authorId: vikramUser.author!.id,
      featuredImage:
        'https://images.unsplash.com/photo-1532375810709-75b1da00537c?auto=format&fit=crop&w=1200&q=80',
      imageCaption: 'Regional maritime diplomacy summit backdrop. Demonstration illustrative photograph.',
      isFeatured: false,
      isTrending: false,
      publishedAt: daysAgo(22),
      tagSlugs: ['foreign-policy', 'defence', 'asean'],
      excerpt:
        'Beyond annual leadersâ€™ summits, the Quadâ€™s durability is increasingly measured by public-goods deliveryâ€”from maritime domain awareness to resilient undersea cable networks.',
      content: `
        <h2>Background</h2>
        <p>Revived in 2017 and elevated to leader-level summits in 2021, the Quadrilateral Security Dialogue (Quad) uniting Australia, India, Japan, and the United States has matured from an informal diplomatic consultation into a structured platform for Indo-Pacific regional coordination.</p>

        <h2>Latest Developments</h2>
        <p>Recent working-group initiatives focus heavily on functional public goods: the Indo-Pacific Partnership for Maritime Domain Awareness (IPMDA) provides near-real-time satellite tracking of dark shipping and illegal fishing to coastal states, while joint investments in submarine telecommunication cables and open radio access networks (Open RAN) aim to diversify digital connectivity across Pacific Island and Southeast Asian nations.<sup><a href="#ref-1" class="footnote-ref">[1]</a></sup></p>

        <h2>Stakeholders and Institutional Challenges</h2>
        <p>Sustaining momentum requires aligning four distinct domestic political calendars and bureaucratic procurement systems. For India, keeping the grouping focused on non-military resilience, technology standards, and maritime capacity ensures strong alignment with ASEAN centrality.</p>

        <h2>Implications</h2>
        <p>The Quadâ€™s long-term significance lies not in becoming a formal security alliance, but in institutionalising reliable technical, infrastructural, and diplomatic habits of cooperation across the Indo-Pacific.</p>
        ${DEMO_DISCLAIMER}
      `,
      references: [
        {
          title: 'Quad Leadersâ€™ Summit Joint Statements & Working Group Mandates (Demo Citation)',
          source: 'Indo-Pacific Diplomatic Archive',
        },
      ],
    },
    {
      title: 'Explained: How Does Indiaâ€™s GST Council Work?',
      subtitle:
        'Voting weights, consensus norms, compensation cess timelines, and rate rationalisation inside Indiaâ€™s flagship federal institution.',
      slug: 'explained-how-indias-gst-council-works',
      format: ArticleFormat.EXPLAINER,
      categoryId: categories['explainers'],
      authorId: adminUser.author!.id,
      featuredImage:
        'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1200&q=80',
      imageCaption: 'Policy briefing documents and intergovernmental review notes. Demonstration illustrative photograph.',
      isFeatured: false,
      isTrending: false,
      publishedAt: daysAgo(26),
      tagSlugs: ['federalism', 'fiscal-policy', 'constitution'],
      excerpt:
        'Established under Article 279A, the GST Council stands as a rare institutional experiment where the Union and every state negotiate indirect tax rates together.',
      content: `
        <h2>What Happened?</h2>
        <p>Since its launch in July 2017, the Goods and Services Tax (GST) Council has convened more than fifty meetings to adjudicate tax slabs, exemptions, compliance procedures, and administrative disputes across Indiaâ€™s unified indirect tax market.</p>

        <h2>Historical Background</h2>
        <p>Replacing over a dozen central and state indirect levies required a constitutional amendment (101st Amendment Act, 2016) that inserted Article 279A. This created a joint constitutional body chaired by the Union Finance Minister and comprising finance ministers from every state and union territory with a legislature.</p>

        <h2>Why Does It Matter?</h2>
        <p>The Councilâ€™s voting architecture guarantees that neither the Union nor the states can act unilaterally: the Centre holds one-third of the total votes cast, all states collectively hold two-thirds, and any formal decision requires a three-fourths supermajority.</p>

        <h2>Key Facts</h2>
        <ul>
          <li><strong>Consensus Practice:</strong> Despite formal voting rules, nearly every decision to date has been reached through consensus rather than a contested division.</li>
          <li><strong>Rate Structure:</strong> India currently administers multiple primary slabs (0%, 5%, 12%, 18%, 28%) alongside special rates for bullion and precious stones.</li>
          <li><strong>Supreme Court Clarification:</strong> In <em>Mohit Minerals (2022)</em>, the Supreme Court clarified that GST Council recommendations hold persuasive rather than strictly binding force over Parliament and state legislatures, reinforcing cooperative federalism.<sup><a href="#ref-1" class="footnote-ref">[1]</a></sup></li>
        </ul>

        <h2>Implications</h2>
        <p>Upcoming debates centre on consolidating tax slabs to reduce classification disputes, bringing excluded petroleum products within the framework, and establishing an independent dispute-resolution mechanism.</p>
        ${DEMO_DISCLAIMER}
      `,
      references: [
        {
          title: 'Union of India v. Mohit Minerals Pvt. Ltd., 2022 SCC OnLine SC 657 (Demo Citation)',
          source: 'Supreme Court of India',
        },
      ],
    },
    {
      title: 'Urban Governance in India: Why Metropolitan Planning Committees Remain Paper Tigers',
      subtitle:
        'Over three decades after the 74th Constitutional Amendment, Indian cities still lack empowered mayors, unified transport authorities, and buoyant municipal revenues.',
      slug: 'urban-governance-india-metropolitan-planning-committees',
      format: ArticleFormat.ANALYSIS,
      categoryId: categories['public-policy'],
      authorId: meeraUser.author!.id,
      featuredImage:
        'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1200&q=80',
      imageCaption: 'High-density urban corridor and transit infrastructure. Demonstration illustrative photograph.',
      isFeatured: false,
      isTrending: false,
      publishedAt: daysAgo(31),
      tagSlugs: ['urban-planning', 'federalism', 'constitution'],
      excerpt:
        'Indiaâ€™s rapid urbanisation collides with fragmented parastatal agencies and weak municipal finances, undermining housing, transit, and climate resilience.',
      content: `
        <h2>Background</h2>
        <p>The 74th Constitutional Amendment Act of 1992 envisaged democratically elected Urban Local Bodies (ULBs) as institutions of self-government, supported by Metropolitan Planning Committees (MPCs) under Article 243ZE to coordinate spatial, transit, and ecological planning across fast-growing city-regions.</p>

        <h2>Latest Developments and Institutional Bottlenecks</h2>
        <p>Thirty years on, functional devolution remains incomplete across most Indian states. Key urban servicesâ€”water supply, public bus systems, slum redevelopment, and land-use zoningâ€”frequently remain housed in state-controlled parastatal boards unaccountable to elected municipal councils.</p>
        <p>Own-source municipal revenue in India hovers near 0.5 percent of GDP, far lower than peer developing economies, leaving cities heavily dependent on unpredictable state grants and central mission schemes.<sup><a href="#ref-1" class="footnote-ref">[1]</a></sup></p>

        <h2>Policy Implications</h2>
        <p>Unlocking urban productivity requires three interlocking reforms: full operationalisation of MPCs with technical planning secretariats, empowering directly elected or five-year-term mayors with executive oversight over municipal commissioners, and digitising property tax rolls to unlock municipal bond financing.</p>
        ${DEMO_DISCLAIMER}
      `,
      references: [
        {
          title: 'Municipal Finances and the 74th Amendment Assessment (Demo Citation)',
          source: 'Urban Policy Research Forum',
        },
      ],
    },
    {
      title: "India's Climate Commitments: Assessing Progress Toward Net Zero by 2070",
      subtitle:
        'Evaluating renewable grid integration, coal phase-down financing, and green hydrogen economics across Indiaâ€™s energy transition.',
      slug: 'indias-climate-commitments-net-zero-2070',
      format: ArticleFormat.RESEARCH,
      categoryId: categories['economy'],
      authorId: kavitaUser.author!.id,
      featuredImage:
        'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1200&q=80',
      imageCaption: 'Utility-scale solar photovoltaic installation. Demonstration illustrative photograph.',
      isFeatured: false,
      isTrending: false,
      publishedAt: daysAgo(38),
      tagSlugs: ['climate', 'energy-policy', 'fiscal-policy'],
      abstract:
        'This demonstration paper tracks Indiaâ€™s installed non-fossil power capacity milestones alongside grid storage deficits, distribution utility (DISCOM) financial distress, and concessional climate finance gaps.',
      researchQuestion:
        'What grid-flexibility and utility-reform milestones must India achieve by 2030 to keep its 2070 net-zero pathway economically viable?',
      methodology:
        'Review of installed generation capacity trajectories, levelised cost of storage trends, and balance-sheet stress across state power distribution companies.',
      policyImplications:
        'Accelerating pumped hydro and battery energy storage tenders, reforming agricultural cross-subsidies, and deepening domestic carbon credit markets.',
      excerpt:
        'Solar and wind capacity additions have surged, but deep decarbonisation now hinges on grid storage, DISCOM solvency, and industrial transition finance.',
      content: `
        <h2>1. Background</h2>
        <p>At COP26, India committed to achieving net-zero emissions by 2070 alongside ambitious 2030 milestones, including 500 GW of non-fossil electricity capacity and a 45 percent reduction in emissions intensity of GDP relative to 2005 levels.<sup><a href="#ref-1" class="footnote-ref">[1]</a></sup></p>

        <div data-chart="true" data-chart-type="bar" data-chart-title="Illustrative Demonstration: Non-Fossil Installed Power Capacity Trajectory (GW)" data-chart-unit=" GW" data-chart-source="Illustrative demonstration trajectory for analytical presentation" data-chart-data='[{"label":"2018","value":114},{"label":"2021","value":157},{"label":"2024","value":199},{"label":"2030 Target","value":500}]'></div>

        <h2>2. Evidence and Bottlenecks</h2>
        <p>While utility-scale solar tariffs have fallen dramatically, evening peak demand continues to rely heavily on thermal baseload generation. Integrating intermittent renewables at scale requires rapid deployment of grid-scale battery storage, interstate high-voltage transmission corridors, and time-of-day electricity pricing.</p>
        <p>Simultaneously, financially strained state DISCOMs often delay power purchase payments, raising risk premiums for clean-energy developers.</p>

        <h2>3. Conclusion</h2>
        <p>Indiaâ€™s green transition is both a climate imperative and an industrial opportunityâ€”provided regulatory reforms strengthen power utility balance sheets and lower the cost of domestic transition capital.</p>
        ${DEMO_DISCLAIMER}
      `,
      references: [
        {
          title: 'Indiaâ€™s Long-Term Low-Carbon Development Strategy (Demo Citation)',
          source: 'UNFCCC Submission Archive',
        },
      ],
    },
    {
      title: 'Opinion: Reforming Parliamentary Standing Committees for Deeper Legislative Scrutiny',
      subtitle:
        'Declining bill referral rates and short legislative sessions weaken executive oversight in Indiaâ€™s democracy.',
      slug: 'opinion-reforming-parliamentary-standing-committees',
      format: ArticleFormat.OPINION,
      categoryId: categories['opinion'],
      authorId: adminUser.author!.id,
      featuredImage:
        'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=1200&q=80',
      imageCaption: 'Legislative chamber architecture. Demonstration illustrative photograph.',
      isFeatured: false,
      isTrending: false,
      publishedAt: daysAgo(42),
      tagSlugs: ['parliament', 'constitution', 'federalism'],
      excerpt:
        'Mandating committee scrutiny for complex legislation and resourcing non-partisan research staff would restore Parliamentâ€™s deliberative strength.',
      content: `
        <h2>Central Argument</h2>
        <p>Department-related Standing Committees are the quiet engine room of parliamentary democracy. Away from television cameras and partisan floor disruptions, cross-party committees summon domain experts, hear citizen associations, and examine statutory clauses line by line. Yet the share of bills referred to committees has fluctuated sharply over recent parliamentary terms.</p>

        <h2>Supporting Evidence</h2>
        <p>Legislation drafted without structured stakeholder hearings frequently generates avoidable litigation and frequent corrective amendments within months of enactment. By contrast, bills vetted through extended committee review display clearer statutory drafting and broader consensus.</p>

        <h2>Counterarguments</h2>
        <p>Executive ministries often argue that committee referrals delay urgent economic or administrative reforms. However, setting fixed 60-to-90-day reporting timelines balances legislative speed with meaningful scrutiny.</p>

        <h2>Author's Conclusion</h2>
        <p>Strong majorities govern best when tested by rigorous legislative scrutiny. Institutionalising mandatory committee referral rules and dedicated policy research staff for MPs would elevate governance quality across party lines.</p>
        ${DEMO_DISCLAIMER}
      `,
      references: [
        {
          title: 'Parliamentary Committee Referral Trends in India (Demo Citation)',
          source: 'Legislative Studies Compendium',
        },
      ],
    },
    {
      title: 'Primary Healthcare Staffing and District Hospitals: Lessons from State Reforms',
      subtitle:
        'How Tamil Nadu, Kerala, and Odisha illustrate divergent approaches to medical procurement, rural doctor retention, and primary care.',
      slug: 'primary-healthcare-staffing-district-hospitals-state-reforms',
      format: ArticleFormat.ANALYSIS,
      categoryId: categories['public-policy'],
      authorId: meeraUser.author!.id,
      featuredImage:
        'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1200&q=80',
      imageCaption: 'Public clinic corridor and medical supplies. Demonstration illustrative photograph.',
      isFeatured: false,
      isTrending: false,
      publishedAt: daysAgo(48),
      tagSlugs: ['healthcare', 'federalism'],
      excerpt:
        'While insurance schemes ease catastrophic tertiary costs, reducing out-of-pocket medical expenditure requires functional primary health centres and reliable drug procurement.',
      content: `
        <h2>Background</h2>
        <p>Out-of-pocket expenditure remains a major driver of household vulnerability in India, with outpatient consultations and retail medicines representing over half of private health spending. Strengthening public primary health centres (PHCs) and Health and Wellness Centres is therefore central to universal health coverage.</p>

        <h2>Comparative State Lessons</h2>
        <p>States that maintain transparent, pooled essential-drug procurement corporationsâ€”pioneered by Tamil Naduâ€™s medical services modelâ€”achieve substantially lower unit costs and fewer clinic stock-outs. Equally decisive are dedicated public-health administrative cadres and transparent rural posting incentives that improve specialist retention at district hospitals.<sup><a href="#ref-1" class="footnote-ref">[1]</a></sup></p>

        <h2>Implications</h2>
        <p>Expanding insurance coverage without parallel investment in primary clinics risks inflating private tertiary bills while leaving routine preventive care under-resourced.</p>
        ${DEMO_DISCLAIMER}
      `,
      references: [
        {
          title: 'Public Drug Procurement Models in Indian States (Demo Citation)',
          source: 'Health Systems Policy Journal',
        },
      ],
    },
  ];

  for (const item of articlesData) {
    const wordCount = calculateWordCount(item.content);
    const readingTime = calculateReadingTime(item.content);

    await prisma.article.create({
      data: {
        title: item.title,
        subtitle: item.subtitle,
        slug: item.slug,
        content: item.content,
        excerpt: item.excerpt,
        featuredImage: item.featuredImage,
        imageCaption: item.imageCaption,
        authorId: item.authorId,
        categoryId: item.categoryId,
        format: item.format,
        status: ArticleStatus.PUBLISHED,
        abstract: item.abstract ?? null,
        researchQuestion: item.researchQuestion ?? null,
        methodology: item.methodology ?? null,
        policyImplications: item.policyImplications ?? null,
        seoTitle: item.title.slice(0, 150),
        seoDescription: item.excerpt.slice(0, 300),
        wordCount,
        readingTime,
        viewCount: Math.floor(Math.random() * 1400) + 180,
        isFeatured: item.isFeatured,
        isTrending: item.isTrending,
        publishedAt: item.publishedAt,
        lastEditedAt: item.publishedAt,
        tags: {
          create: item.tagSlugs
            .filter((s) => tags[s])
            .map((s) => ({ tagId: tags[s] })),
        },
        references: {
          create: item.references.map((ref: { title: string; source: string; url?: string }, idx) => ({
            title: ref.title,
            source: ref.source,
            url: ref.url ?? null,
            sortOrder: idx,
          })),
        },
      },
    });
  }

  // Also seed 1 Draft & 1 Under Review article for Admin Dashboard demonstration
  await prisma.article.create({
    data: {
      title: 'Draft: AI Governance in Indian Courts â€” Balancing Efficiency and Due Process',
      subtitle: 'Evaluating pilot translation and case-management tools across High Courts.',
      slug: 'draft-ai-governance-indian-courts',
      content:
        '<h2>Preliminary Notes</h2><p>Working draft examining judicial digitization initiatives, algorithmic transparency standards, and constitutional due-process safeguards.</p>' +
        DEMO_DISCLAIMER,
      excerpt: 'Working draft examining judicial digitization and algorithmic transparency in Indian courts.',
      authorId: meeraUser.author!.id,
      categoryId: categories['technology-society'],
      format: ArticleFormat.RESEARCH,
      status: ArticleStatus.UNDER_REVIEW,
      wordCount: 45,
      readingTime: 1,
      tags: { create: [{ tagId: tags['ai-regulation'] }, { tagId: tags['judiciary'] }] },
    },
  });

  await prisma.article.create({
    data: {
      title: 'Draft: India-EU Trade Negotiations and Carbon Border Adjustment Mechanisms',
      subtitle: 'Preparing Indian steel and aluminium exporters for EU CBAM compliance.',
      slug: 'draft-india-eu-trade-cbam-compliance',
      content:
        '<h2>Outline</h2><p>Initial draft tracking bilateral free trade discussions and industrial decarbonisation reporting requirements.</p>' +
        DEMO_DISCLAIMER,
      excerpt: 'Initial draft tracking EU CBAM compliance for Indian industrial exporters.',
      authorId: kavitaUser.author!.id,
      categoryId: categories['economy'],
      format: ArticleFormat.ANALYSIS,
      status: ArticleStatus.DRAFT,
      wordCount: 30,
      readingTime: 1,
      tags: { create: [{ tagId: tags['trade'] }, { tagId: tags['climate'] }] },
    },
  });

  // â”€â”€â”€ Newsletter Subscribers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const demoSubscribers = [
    'reader.one@example.org',
    'policy.fellow@example.org',
    'research.desk@example.org',
    'editorial.demo@example.org',
  ];

  for (const email of demoSubscribers) {
    await prisma.newsletterSubscriber.create({
      data: { email, isActive: true },
    });
  }

  // â”€â”€â”€ Demo Reader Account & Sample Engagement â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const readerHash = await bcrypt.hash('PolicyNotebookReader2024!', 12);
  const demoReader = await prisma.user.create({
    data: {
      email: 'reader@thepolicynotebook.in',
      passwordHash: readerHash,
      displayName: 'Rohan Verma',
      role: UserRole.READER,
      isActive: true,
    },
  });

  const leadArticle = await prisma.article.findFirst({
    where: { isFeatured: true, status: ArticleStatus.PUBLISHED },
  });

  if (leadArticle) {
    await prisma.articleLike.create({
      data: { articleId: leadArticle.id, userId: demoReader.id },
    });
    await prisma.articleComment.create({
      data: {
        articleId: leadArticle.id,
        userId: demoReader.id,
        content:
          'Clear breakdown of how cesses and surcharges narrow the divisible tax poolâ€”looking forward to the Sixteenth Finance Commission analysis follow-up.',
      },
    });
  }

  console.log('Seed complete:');
  console.log('- 4 demo authors/users created (Admin: admin@thepolicynotebook.in)');
  console.log('- 1 demo reader created (reader@thepolicynotebook.in / PolicyNotebookReader2024!)');
  console.log('- 8 categories and 18 tags created');
  console.log('- 12 demonstration articles created (10 published, 1 under review, 1 draft)');
  console.log('- 4 demonstration newsletter subscribers created');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

