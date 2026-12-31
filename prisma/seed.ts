import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const onlyIfEmpty = process.argv.includes("--if-empty");

  if (onlyIfEmpty) {
    const [existingRestaurants, existingUsers] = await Promise.all([
      prisma.restaurant.count(),
      prisma.user.count(),
    ]);
    if (existingRestaurants > 0 || existingUsers > 0) {
      console.log(
        `Banco já inicializado (${existingRestaurants} restaurante(s), ${existingUsers} usuário(s)). Pulando seed inicial.`
      );
      return;
    }
  }

  console.log("Iniciando seed da Capturar Solutions + Bertola Parrilla...");

  // Limpa dados anteriores somente quando executado manualmente sem --if-empty
  if (!onlyIfEmpty) {
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.addon.deleteMany();
    await prisma.addonGroup.deleteMany();
    await prisma.menuItem.deleteMany();
    await prisma.category.deleteMany();
    await prisma.coupon.deleteMany();
    await prisma.user.deleteMany();
    await prisma.restaurant.deleteMany();
  }

  // 1. Restaurante Piloto: Bertola Parrilla (100% fiel ao Brand Book)
  const bertola = await prisma.restaurant.create({
    data: {
      slug: "bertola",
      name: "Bertola Parrilla",
      tagline: "Buena Comida. Buenos Amigos.",
      description:
        "Cortes nobres preparados na brasa, técnica de parrilla argentina e uruguaia e hospitalidade à mesa.",
      heroImageUrl: "/images/bertola/hero-parrilla.jpg",
      colorBgDark: "#0B0B0B",
      colorAccent: "#7A1F16",
      colorSecondary: "#C17A47",
      colorLight: "#E8D8C7",
      active: true,
      serviceFeePercent: 0, // Ata de Reunião: remover taxa de serviço no Bertola
      showAddonImages: true, // Alternável no admin ou cardápio para avaliação
      pixKey: "financeiro@bertolaparrilla.com.br",
      pixReceiverName: "BERTOLA PARRILLA",
      pixCity: "FORTALEZA",
      openingHours: "Ter a Dom • 11h30 às 23h",
      executiveHours: "Almoço executivo: Segunda a Sexta, das 11h30 às 15h",
      address: "Rua da Parrilla, 2022 • Centro Gastronômico",
      phone: "(85) 99920-2200",
      tableCount: 24,
      posIntegration: "NONE",
    },
  });

  // 2. Restaurante Fictício Demo para prospecção comercial em tablets (Ata de Reunião)
  const demo = await prisma.restaurant.create({
    data: {
      slug: "demo",
      name: "Casa Brava Grill",
      tagline: "Ambiente Demonstrativo • Capturar Solutions",
      description:
        "Restaurante fictício criado para apresentações comerciais presenciais em tablets.",
      heroImageUrl: "/images/bertola/hero-parrilla.jpg",
      colorBgDark: "#111315",
      colorAccent: "#8B2635",
      colorSecondary: "#D4A373",
      colorLight: "#F4EDE4",
      active: true,
      serviceFeePercent: 10,
      showAddonImages: true,
      pixKey: "demo@capturarsolutions.com.br",
      pixReceiverName: "CASA BRAVA DEMO",
      pixCity: "FORTALEZA",
      openingHours: "Todos os dias • 12h às 23h",
      executiveHours: "Menu executivo: Seg a Sex, 12h às 15h",
      address: "Showroom Digital Capturar Solutions",
      phone: "(85) 98800-0000",
      tableCount: 16,
      posIntegration: "NONE",
    },
  });

  // 3. Usuários individuais (Master Capturar + Admin Bertola + Cozinha/Caixa Bertola)
  const [masterHash, adminHash, kitchenHash, demoAdminHash] = await Promise.all([
    bcrypt.hash("capturar2026", 10),
    bcrypt.hash("bertola2026", 10),
    bcrypt.hash("cozinha2026", 10),
    bcrypt.hash("demo2026", 10),
  ]);

  await prisma.user.createMany({
    data: [
      {
        name: "Abraham Félix (Capturar Master)",
        email: "master@capturarsolutions.com",
        passwordHash: masterHash,
        role: "MASTER",
        authProvider: "EMAIL",
      },
      {
        name: "Gestão Bertola Parrilla",
        email: "admin@bertolaparrilla.com",
        passwordHash: adminHash,
        role: "RESTAURANT_ADMIN",
        restaurantId: bertola.id,
        authProvider: "EMAIL",
      },
      {
        name: "Cozinha & Caixa Bertola",
        email: "cozinha@bertolaparrilla.com",
        passwordHash: kitchenHash,
        role: "KITCHEN",
        restaurantId: bertola.id,
        authProvider: "EMAIL",
      },
      {
        name: "Gerente Demo",
        email: "admin@demo.capturarsolutions.com",
        passwordHash: demoAdminHash,
        role: "RESTAURANT_ADMIN",
        restaurantId: demo.id,
        authProvider: "EMAIL",
      },
    ],
  });

  // 4. Categorias do Bertola Parrilla
  const catEntradas = await prisma.category.create({
    data: {
      restaurantId: bertola.id,
      name: "Entradas na Brasa",
      slug: "entradas",
      description: "Para abrir o apetite enquanto a parrilla trabalha.",
      sortOrder: 1,
    },
  });

  const catCortes = await prisma.category.create({
    data: {
      restaurantId: bertola.id,
      name: "Cortes da Parrilla",
      slug: "cortes",
      description: "O sabor da parrilla começa na escolha do corte.",
      sortOrder: 2,
    },
  });

  const catExecutivo = await prisma.category.create({
    data: {
      restaurantId: bertola.id,
      name: "Almoço Executivo",
      slug: "executivo",
      description: "Seu almoço merece uma pausa à altura. Seg a Sex, 11h30 às 15h.",
      sortOrder: 3,
    },
  });

  const catAcompanhamentos = await prisma.category.create({
    data: {
      restaurantId: bertola.id,
      name: "Acompanhamentos",
      slug: "acompanhamentos",
      description: "Clássicos de parrilla para compartilhar à mesa.",
      sortOrder: 4,
    },
  });

  const catBebidas = await prisma.category.create({
    data: {
      restaurantId: bertola.id,
      name: "Vinhos & Bebidas",
      slug: "bebidas",
      description: "Rótulos argentinos selecionados e drinks autorais.",
      sortOrder: 5,
    },
  });

  const catSobremesas = await prisma.category.create({
    data: {
      restaurantId: bertola.id,
      name: "Sobremesas",
      slug: "sobremesas",
      description: "Finalização doce com tradição platina.",
      sortOrder: 6,
    },
  });

  // 5. Itens do Cardápio do Bertola Parrilla
  const provoleta = await prisma.menuItem.create({
    data: {
      restaurantId: bertola.id,
      categoryId: catEntradas.id,
      name: "Provoleta na Chapa de Ferro",
      description:
        "Queijo provolone argentino grelhado até formar crosta dourada, finalizado com orégano fresco, azeite extravirgem e tomates confitados na brasa.",
      priceCents: 4600,
      imageUrl: "/images/bertola/provoleta.jpg",
      featured: true,
      badge: "Entrada Clássica",
      prepTimeMin: 12,
      sortOrder: 1,
    },
  });

  const choripan = await prisma.menuItem.create({
    data: {
      restaurantId: bertola.id,
      categoryId: catEntradas.id,
      name: "Choripán Artesanal Bertola",
      description:
        "Linguiça parrillera artesanal grelhada na brasa em pão crocante de fermentação natural, servido com chimichurri da casa.",
      priceCents: 3800,
      imageUrl: "/images/bertola/provoleta.jpg",
      featured: false,
      badge: "Na Brasa",
      prepTimeMin: 10,
      sortOrder: 2,
    },
  });

  const bifeAncho = await prisma.menuItem.create({
    data: {
      restaurantId: bertola.id,
      categoryId: catCortes.id,
      name: "Bife de Ancho 350g",
      description:
        "Corte nobre do dianteiro com marmoreio intenso, selado na brasa viva e finalizado com flor de sal. Acompanha chimichurri artesanal.",
      priceCents: 11800,
      imageUrl: "/images/bertola/bife-ancho.jpg",
      featured: true,
      badge: "Carro-Chefe",
      prepTimeMin: 22,
      askDoneness: true,
      sortOrder: 1,
    },
  });

  const bifeChorizo = await prisma.menuItem.create({
    data: {
      restaurantId: bertola.id,
      categoryId: catCortes.id,
      name: "Bife de Chorizo 350g",
      description:
        "Clássico corte argentino de contrafilé alto com capa de gordura dourada na grelha, servido com alho confitado e alecrim.",
      priceCents: 11200,
      imageUrl: "/images/bertola/bife-chorizo.jpg",
      featured: true,
      badge: "Sugestão do Parrillero",
      prepTimeMin: 22,
      askDoneness: true,
      sortOrder: 2,
    },
  });

  const assadoTira = await prisma.menuItem.create({
    data: {
      restaurantId: bertola.id,
      categoryId: catCortes.id,
      name: "Assado de Tira na Brasa 450g",
      description:
        "Costela bovina cortada transversalmente no estilo uruguaio, sabor profundo de brasa e textura macia.",
      priceCents: 12600,
      imageUrl: "/images/bertola/hero-parrilla.jpg",
      featured: false,
      badge: "Tradição",
      prepTimeMin: 25,
      askDoneness: true,
      sortOrder: 3,
    },
  });

  const executivoPicanha = await prisma.menuItem.create({
    data: {
      restaurantId: bertola.id,
      categoryId: catExecutivo.id,
      name: "Executivo Picanha na Parrilla",
      description:
        "220g de picanha grelhada no ponto de sua escolha, acompanhada de papas rústicas, farofa na manteiga de garrafa e salada de rúcula.",
      priceCents: 6800,
      imageUrl: "/images/bertola/executivo-parrilla.jpg",
      featured: true,
      badge: "Almoço Executivo",
      prepTimeMin: 18,
      askDoneness: true,
      sortOrder: 1,
    },
  });

  const executivoAncho = await prisma.menuItem.create({
    data: {
      restaurantId: bertola.id,
      categoryId: catExecutivo.id,
      name: "Executivo Ancho & Arroz Biro-Biro",
      description:
        "220g de Bife de Ancho na brasa com arroz biro-biro artesanal, batata palha crocante e vinagrete da casa.",
      priceCents: 7200,
      imageUrl: "/images/bertola/bife-ancho.jpg",
      featured: false,
      badge: "Seg a Sex • 11h30–15h",
      prepTimeMin: 18,
      askDoneness: true,
      sortOrder: 2,
    },
  });

  const papasRusticas = await prisma.menuItem.create({
    data: {
      restaurantId: bertola.id,
      categoryId: catAcompanhamentos.id,
      name: "Papas Rústicas ao Alecrim",
      description:
        "Batatas cortadas à mão, fritas em dupla imersão e finalizadas com sal em flocos, páprica defumada e alecrim fresco.",
      priceCents: 3200,
      imageUrl: "/images/bertola/papas-rusticas.jpg",
      featured: false,
      prepTimeMin: 12,
      sortOrder: 1,
    },
  });

  const farofaCasa = await prisma.menuItem.create({
    data: {
      restaurantId: bertola.id,
      categoryId: catAcompanhamentos.id,
      name: "Farofa Bertola na Manteiga",
      description:
        "Farinha de mandioca artesanal tostada na manteiga dourada com bacon crocante e cebolinha fresca.",
      priceCents: 2600,
      imageUrl: "/images/bertola/farofa-manteiga.jpg",
      featured: false,
      prepTimeMin: 8,
      sortOrder: 2,
    },
  });

  const tacaMalbec = await prisma.menuItem.create({
    data: {
      restaurantId: bertola.id,
      categoryId: catBebidas.id,
      name: "Taça Malbec Mendoza Reserva",
      description:
        "Vinho tinto encorpado de altitude com notas de ameixa madura e toque sutil de carvalho. Harmonização ideal para cortes na brasa.",
      priceCents: 3900,
      imageUrl: "/images/bertola/malbec-taca.jpg",
      featured: true,
      badge: "Harmoniza com Cortes",
      prepTimeMin: 4,
      sortOrder: 1,
    },
  });

  const drinkDefumado = await prisma.menuItem.create({
    data: {
      restaurantId: bertola.id,
      categoryId: catBebidas.id,
      name: "Cítrico Defumado no Alecrim",
      description:
        "Drink autoral refrescante com cítricos frescos, xarope artesanal de especiarias e ramo de alecrim tostado na brasa.",
      priceCents: 3400,
      imageUrl: "/images/bertola/drink-clericot.jpg",
      featured: false,
      badge: "Autoral",
      prepTimeMin: 6,
      sortOrder: 2,
    },
  });

  const aguaGas = await prisma.menuItem.create({
    data: {
      restaurantId: bertola.id,
      categoryId: catBebidas.id,
      name: "Água Mineral com Gás & Limão Siciliano",
      description: "Servida bem gelada com rodelas frescas de limão siciliano.",
      priceCents: 1100,
      imageUrl: "/images/bertola/drink-clericot.jpg",
      featured: false,
      prepTimeMin: 3,
      sortOrder: 3,
    },
  });

  const panquecaDulce = await prisma.menuItem.create({
    data: {
      restaurantId: bertola.id,
      categoryId: catSobremesas.id,
      name: "Panqueque de Dulce de Leche",
      description:
        "Massa fina caramelizada na hora, recheada com autêntico doce de leite argentino e acompanhada de sorvete de baunilha artesanal.",
      priceCents: 3600,
      imageUrl: "/images/bertola/panqueca-dulce.jpg",
      featured: true,
      badge: "Clássico Argentino",
      prepTimeMin: 12,
      sortOrder: 1,
    },
  });

  // Configura sugestões de harmonização cruzada nos pratos principais
  await prisma.menuItem.update({
    where: { id: bifeAncho.id },
    data: { suggestedIds: JSON.stringify([tacaMalbec.id, papasRusticas.id, panquecaDulce.id]) },
  });
  await prisma.menuItem.update({
    where: { id: bifeChorizo.id },
    data: { suggestedIds: JSON.stringify([tacaMalbec.id, provoleta.id, farofaCasa.id]) },
  });
  await prisma.menuItem.update({
    where: { id: executivoPicanha.id },
    data: { suggestedIds: JSON.stringify([drinkDefumado.id, panquecaDulce.id]) },
  });

  // 6. Grupos de Adicionais (com fotos reais para testar versão COM imagem vs SEM imagem)
  const grpMolhos = await prisma.addonGroup.create({
    data: {
      restaurantId: bertola.id,
      name: "Molhos & Acabamentos da Casa",
      minSelect: 0,
      maxSelect: 3,
      appliesToCategories: JSON.stringify(["cortes", "executivo", "entradas"]),
      sortOrder: 1,
    },
  });

  const grpExtras = await prisma.addonGroup.create({
    data: {
      restaurantId: bertola.id,
      name: "Acompanhamentos para sua Mesa",
      minSelect: 0,
      maxSelect: 3,
      appliesToCategories: JSON.stringify(["cortes", "executivo"]),
      sortOrder: 2,
    },
  });

  await prisma.addon.createMany({
    data: [
      {
        restaurantId: bertola.id,
        groupId: grpMolhos.id,
        name: "Chimichurri Tradicional Extra",
        description: "Salsa fresca, alho, orégano, pimenta calabresa e azeite.",
        priceCents: 800,
        imageUrl: "/images/bertola/chimichurri-molho.jpg",
        sortOrder: 1,
      },
      {
        restaurantId: bertola.id,
        groupId: grpMolhos.id,
        name: "Manteiga de Ervas & Alho Assado",
        description: "Derretida sobre o corte quente na finalização.",
        priceCents: 900,
        imageUrl: "/images/bertola/bife-chorizo.jpg",
        sortOrder: 2,
      },
      {
        restaurantId: bertola.id,
        groupId: grpExtras.id,
        name: "Porção Extra de Farofa na Manteiga",
        description: "Farinha artesanal tostada com bacon crocante.",
        priceCents: 1600,
        imageUrl: "/images/bertola/farofa-manteiga.jpg",
        sortOrder: 1,
      },
      {
        restaurantId: bertola.id,
        groupId: grpExtras.id,
        name: "Papas Rústicas Individuais",
        description: "Crocantes com alecrim e páprica defumada.",
        priceCents: 1900,
        imageUrl: "/images/bertola/papas-rusticas.jpg",
        sortOrder: 2,
      },
      {
        restaurantId: bertola.id,
        groupId: grpExtras.id,
        name: "Taça de Malbec para Harmonizar",
        description: "Harmonização sugerida pela casa.",
        priceCents: 3900,
        imageUrl: "/images/bertola/malbec-taca.jpg",
        sortOrder: 3,
      },
    ],
  });

  // 7. Cupons de Desconto do Bertola
  await prisma.coupon.createMany({
    data: [
      {
        restaurantId: bertola.id,
        code: "BRASA10",
        description: "10% de desconto em pedidos acima de R$ 80",
        discountType: "PERCENT",
        discountValue: 10,
        minOrderCents: 8000,
        active: true,
        usageCount: 4,
      },
      {
        restaurantId: bertola.id,
        code: "PARRILLA15",
        description: "R$ 15 de desconto para clientes da casa",
        discountType: "FIXED",
        discountValue: 1500,
        minOrderCents: 10000,
        active: true,
        usageCount: 2,
      },
    ],
  });

  // 8. Cardápio básico no restaurante /demo (prospecção comercial)
  const demoCat = await prisma.category.create({
    data: {
      restaurantId: demo.id,
      name: "Destaques da Casa",
      slug: "destaques",
      description: "Menu demonstrativo para apresentações em tablet.",
      sortOrder: 1,
    },
  });

  await prisma.menuItem.createMany({
    data: [
      {
        restaurantId: demo.id,
        categoryId: demoCat.id,
        name: "Entrecôte na Brasa 320g",
        description: "Corte selecionado na grelha com batatas rústicas e molho chimichurri.",
        priceCents: 9800,
        imageUrl: "/images/bertola/bife-ancho.jpg",
        featured: true,
        badge: "Demo Destaque",
        askDoneness: true,
        sortOrder: 1,
      },
      {
        restaurantId: demo.id,
        categoryId: demoCat.id,
        name: "Provoleta Gratinada",
        description: "Queijo provolone na frigideira de ferro com ervas finas.",
        priceCents: 4200,
        imageUrl: "/images/bertola/provoleta.jpg",
        featured: true,
        sortOrder: 2,
      },
      {
        restaurantId: demo.id,
        categoryId: demoCat.id,
        name: "Taça de Vinho Tinto Reserva",
        description: "Harmonização sugerida para carnes vermelhas.",
        priceCents: 3600,
        imageUrl: "/images/bertola/malbec-taca.jpg",
        featured: false,
        sortOrder: 3,
      },
    ],
  });

  // 9. Pedidos realistas para popular KDS (Novo / Em preparo / Pronto) e Dashboard de Métricas por Horário
  const now = new Date();
  const makeTimeToday = (hour: number, minute: number) => {
    const d = new Date(now);
    d.setHours(hour, minute, 0, 0);
    return d;
  };

  const sampleOrders = [
    {
      num: 101,
      table: "04",
      customer: "Carlos Mendes",
      status: "READY",
      paymentMethod: "PIX",
      paymentStatus: "PAID",
      createdAt: makeTimeToday(12, 10),
      items: [
        { item: executivoPicanha, qty: 2, doneness: "Ao Ponto" },
        { item: aguaGas, qty: 2 },
      ],
    },
    {
      num: 102,
      table: "07",
      customer: "Mariana Costa",
      status: "READY",
      paymentMethod: "CASHIER_CARD",
      paymentStatus: "PAID",
      createdAt: makeTimeToday(12, 35),
      items: [
        { item: executivoAncho, qty: 1, doneness: "Mal Passado" },
        { item: drinkDefumado, qty: 1 },
      ],
    },
    {
      num: 103,
      table: "12",
      customer: "Rafael & Ana",
      status: "READY",
      paymentMethod: "PIX",
      paymentStatus: "PAID",
      createdAt: makeTimeToday(13, 15),
      items: [
        { item: bifeAncho, qty: 2, doneness: "Ao Ponto" },
        { item: provoleta, qty: 1 },
        { item: tacaMalbec, qty: 2 },
      ],
    },
    {
      num: 104,
      table: "02",
      customer: "Lucas Ferreira",
      status: "READY",
      paymentMethod: "CASHIER_CASH",
      paymentStatus: "PAID",
      createdAt: makeTimeToday(13, 48),
      items: [
        { item: executivoPicanha, qty: 1, doneness: "Ao Ponto" },
        { item: panquecaDulce, qty: 1 },
      ],
    },
    {
      num: 105,
      table: "15",
      customer: "Fernanda Alves",
      status: "READY",
      paymentMethod: "PIX",
      paymentStatus: "PAID",
      createdAt: makeTimeToday(19, 20),
      items: [
        { item: bifeChorizo, qty: 1, doneness: "Ao Ponto para Mal" },
        { item: papasRusticas, qty: 1 },
        { item: tacaMalbec, qty: 1 },
      ],
    },
    {
      num: 106,
      table: "09",
      customer: "Thiago Rocha",
      status: "READY",
      paymentMethod: "PIX",
      paymentStatus: "PAID",
      createdAt: makeTimeToday(20, 5),
      items: [
        { item: bifeAncho, qty: 2, doneness: "Ao Ponto" },
        { item: farofaCasa, qty: 1 },
        { item: panquecaDulce, qty: 2 },
      ],
    },
    {
      num: 107,
      table: "05",
      customer: "Mesa 05 • Camila",
      status: "PREPARING",
      paymentMethod: "PIX",
      paymentStatus: "PAID",
      createdAt: new Date(now.getTime() - 14 * 60 * 1000),
      items: [
        { item: bifeAncho, qty: 1, doneness: "Mal Passado" },
        { item: provoleta, qty: 1 },
        { item: tacaMalbec, qty: 2 },
      ],
    },
    {
      num: 108,
      table: "11",
      customer: "Bruno & Amigos",
      status: "PREPARING",
      paymentMethod: "CASHIER_CARD",
      paymentStatus: "PENDING",
      createdAt: new Date(now.getTime() - 9 * 60 * 1000),
      items: [
        { item: assadoTira, qty: 1, doneness: "Ao Ponto" },
        { item: choripan, qty: 2 },
        { item: papasRusticas, qty: 1 },
      ],
    },
    {
      num: 109,
      table: "03",
      customer: "Juliana Martins",
      status: "NEW",
      paymentMethod: "PIX",
      paymentStatus: "PAID",
      createdAt: new Date(now.getTime() - 3 * 60 * 1000),
      items: [
        { item: bifeChorizo, qty: 1, doneness: "Ao Ponto" },
        { item: drinkDefumado, qty: 1 },
        { item: panquecaDulce, qty: 1 },
      ],
    },
  ];

  for (const ord of sampleOrders) {
    const subtotal = ord.items.reduce((acc, i) => acc + i.item.priceCents * i.qty, 0);
    await prisma.order.create({
      data: {
        orderNumber: ord.num,
        restaurantId: bertola.id,
        tableNumber: ord.table,
        customerName: ord.customer,
        status: ord.status,
        paymentMethod: ord.paymentMethod,
        paymentStatus: ord.paymentStatus,
        pixReceiptCode:
          ord.paymentMethod === "PIX" ? `PIX-BRT-${ord.num}984` : null,
        subtotalCents: subtotal,
        discountCents: 0,
        serviceFeeCents: 0,
        totalCents: subtotal,
        createdAt: ord.createdAt,
        items: {
          create: ord.items.map((entry) => ({
            menuItemId: entry.item.id,
            nameSnapshot: entry.item.name,
            unitPriceCents: entry.item.priceCents,
            quantity: entry.qty,
            doneness: entry.doneness ?? null,
            addonsJson: "[]",
            totalPriceCents: entry.item.priceCents * entry.qty,
          })),
        },
      },
    });
  }

  console.log("Seed concluído com sucesso!");
  console.log("Contas criadas:");
  console.log(" - Master Capturar: master@capturarsolutions.com / capturar2026");
  console.log(" - Admin Bertola:   admin@bertolaparrilla.com / bertola2026");
  console.log(" - Cozinha Bertola: cozinha@bertolaparrilla.com / cozinha2026");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
