export interface RegionCommunes {
  region: string;
  shortRegion: string;
  communes: readonly string[];
}

export const COMMUNES_BY_REGION: readonly RegionCommunes[] = [
  {
    region: "Región Metropolitana de Santiago",
    shortRegion: "RM",
    communes: [
      "Alhué", "Buin", "Calera de Tango", "Cerrillos", "Cerro Navia", "Colina",
      "Conchalí", "Curacaví", "El Bosque", "El Monte", "Estación Central",
      "Huechuraba", "Independencia", "Isla de Maipo", "La Cisterna", "La Florida",
      "La Granja", "La Pintana", "La Reina", "Lampa", "Las Condes", "Lo Barnechea",
      "Lo Espejo", "Lo Prado", "Macul", "Maipú", "María Pinto", "Melipilla",
      "Ñuñoa", "Padre Hurtado", "Paine", "Pedro Aguirre Cerda", "Peñaflor",
      "Peñalolén", "Pirque", "Providencia", "Pudahuel", "Puente Alto", "Quilicura",
      "Quinta Normal", "Recoleta", "Renca", "San Bernardo", "San Joaquín",
      "San José de Maipo", "San Miguel", "San Pedro", "San Ramón", "Santiago",
      "Talagante", "Tiltil", "Vitacura",
    ],
  },
  {
    region: "Arica y Parinacota",
    shortRegion: "Arica y Parinacota",
    communes: ["Arica", "Camarones", "General Lagos", "Putre"],
  },
  {
    region: "Tarapacá",
    shortRegion: "Tarapacá",
    communes: [
      "Alto Hospicio", "Camiña", "Colchane", "Huara", "Iquique", "Pica",
      "Pozo Almonte",
    ],
  },
  {
    region: "Antofagasta",
    shortRegion: "Antofagasta",
    communes: [
      "Antofagasta", "Calama", "María Elena", "Mejillones", "Ollagüe",
      "San Pedro de Atacama", "Sierra Gorda", "Taltal", "Tocopilla",
    ],
  },
  {
    region: "Atacama",
    shortRegion: "Atacama",
    communes: [
      "Alto del Carmen", "Caldera", "Chañaral", "Copiapó", "Diego de Almagro",
      "Freirina", "Huasco", "Tierra Amarilla", "Vallenar",
    ],
  },
  {
    region: "Coquimbo",
    shortRegion: "Coquimbo",
    communes: [
      "Andacollo", "Canela", "Combarbalá", "Coquimbo", "Illapel", "La Higuera",
      "La Serena", "Los Vilos", "Monte Patria", "Ovalle", "Paihuano", "Punitaqui",
      "Río Hurtado", "Salamanca", "Vicuña",
    ],
  },
  {
    region: "Valparaíso",
    shortRegion: "Valparaíso",
    communes: [
      "Algarrobo", "Cabildo", "Calle Larga", "Cartagena", "Casablanca", "Catemu",
      "Concón", "El Quisco", "El Tabo", "Hijuelas", "Isla de Pascua",
      "Juan Fernández", "La Calera", "La Cruz", "La Ligua", "Limache", "Llaillay",
      "Los Andes", "Nogales", "Olmué", "Panquehue", "Papudo", "Petorca",
      "Puchuncaví", "Putaendo", "Quillota", "Quilpué", "Quintero", "Rinconada",
      "San Antonio", "San Esteban", "San Felipe", "Santa María", "Santo Domingo",
      "Valparaíso", "Villa Alemana", "Viña del Mar", "Zapallar",
    ],
  },
  {
    region: "Libertador General Bernardo O’Higgins",
    shortRegion: "O’Higgins",
    communes: [
      "Chépica", "Chimbarongo", "Codegua", "Coinco", "Coltauco", "Doñihue",
      "Graneros", "La Estrella", "Las Cabras", "Litueche", "Lolol", "Machalí",
      "Malloa", "Marchihue", "Mostazal", "Nancagua", "Navidad", "Olivar",
      "Palmilla", "Paredones", "Peralillo", "Peumo", "Pichidegua", "Pichilemu",
      "Placilla", "Pumanque", "Quinta de Tilcoco", "Rancagua", "Rengo", "Requínoa",
      "San Fernando", "San Vicente", "Santa Cruz",
    ],
  },
  {
    region: "Maule",
    shortRegion: "Maule",
    communes: [
      "Cauquenes", "Chanco", "Colbún", "Constitución", "Curepto", "Curicó",
      "Empedrado", "Hualañé", "Licantén", "Linares", "Longaví", "Maule", "Molina",
      "Parral", "Pelarco", "Pelluhue", "Pencahue", "Rauco", "Retiro", "Río Claro",
      "Romeral", "Sagrada Familia", "San Clemente", "San Javier", "San Rafael",
      "Talca", "Teno", "Vichuquén", "Villa Alegre", "Yerbas Buenas",
    ],
  },
  {
    region: "Ñuble",
    shortRegion: "Ñuble",
    communes: [
      "Bulnes", "Chillán", "Chillán Viejo", "Cobquecura", "Coelemu", "Coihueco",
      "El Carmen", "Ninhue", "Ñiquén", "Pemuco", "Pinto", "Portezuelo", "Quillón",
      "Quirihue", "Ránquil", "San Carlos", "San Fabián", "San Ignacio",
      "San Nicolás", "Treguaco", "Yungay",
    ],
  },
  {
    region: "Biobío",
    shortRegion: "Biobío",
    communes: [
      "Alto Biobío", "Antuco", "Arauco", "Cabrero", "Cañete", "Chiguayante",
      "Concepción", "Contulmo", "Coronel", "Curanilahue", "Florida", "Hualpén",
      "Hualqui", "Laja", "Lebu", "Los Álamos", "Los Ángeles", "Lota", "Mulchén",
      "Nacimiento", "Negrete", "Penco", "Quilaco", "Quilleco",
      "San Pedro de la Paz", "San Rosendo", "Santa Bárbara", "Santa Juana",
      "Talcahuano", "Tirúa", "Tomé", "Tucapel", "Yumbel",
    ],
  },
  {
    region: "La Araucanía",
    shortRegion: "Araucanía",
    communes: [
      "Angol", "Carahue", "Cholchol", "Collipulli", "Cunco", "Curacautín",
      "Curarrehue", "Ercilla", "Freire", "Galvarino", "Gorbea", "Lautaro",
      "Loncoche", "Lonquimay", "Los Sauces", "Lumaco", "Melipeuco",
      "Nueva Imperial", "Padre Las Casas", "Perquenco", "Pitrufquén", "Pucón",
      "Purén", "Renaico", "Saavedra", "Temuco", "Teodoro Schmidt", "Toltén",
      "Traiguén", "Victoria", "Vilcún", "Villarrica",
    ],
  },
  {
    region: "Los Ríos",
    shortRegion: "Los Ríos",
    communes: [
      "Corral", "Futrono", "La Unión", "Lago Ranco", "Lanco", "Los Lagos",
      "Máfil", "Mariquina", "Paillaco", "Panguipulli", "Río Bueno", "Valdivia",
    ],
  },
  {
    region: "Los Lagos",
    shortRegion: "Los Lagos",
    communes: [
      "Ancud", "Calbuco", "Castro", "Chaitén", "Chonchi", "Cochamó",
      "Curaco de Vélez", "Dalcahue", "Fresia", "Frutillar", "Futaleufú",
      "Hualaihué", "Llanquihue", "Los Muermos", "Maullín", "Osorno", "Palena",
      "Puerto Montt", "Puerto Octay", "Puerto Varas", "Puqueldón", "Purranque",
      "Puyehue", "Queilén", "Quellón", "Quemchi", "Quinchao", "Río Negro",
      "San Juan de la Costa", "San Pablo",
    ],
  },
  {
    region: "Aysén del General Carlos Ibáñez del Campo",
    shortRegion: "Aysén",
    communes: [
      "Aysén", "Chile Chico", "Cisnes", "Cochrane", "Coyhaique", "Guaitecas",
      "Lago Verde", "O’Higgins", "Río Ibáñez", "Tortel",
    ],
  },
  {
    region: "Magallanes y de la Antártica Chilena",
    shortRegion: "Magallanes",
    communes: [
      "Antártica", "Cabo de Hornos", "Laguna Blanca", "Natales", "Porvenir",
      "Primavera", "Punta Arenas", "Río Verde", "San Gregorio", "Timaukel",
      "Torres del Paine",
    ],
  },
];

export interface FlatCommuneOption {
  id: string;
  label: string;
  region: string;
}

export const ALL_COMMUNES: readonly FlatCommuneOption[] =
  COMMUNES_BY_REGION.flatMap((group) =>
    group.communes.map((name) => ({
      id: name,
      label: name,
      region: group.shortRegion,
    }))
  );
