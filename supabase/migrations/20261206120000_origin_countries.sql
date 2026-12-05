-- Bags' origin: a verified list of countries (a blend can have several) instead of free text,
-- so the origins map can place them.

-- ---------------------------------------------------------------------------
-- Countries: ISO 3166-1 (alpha-2 code, numeric code for map shapes, Spanish name).
-- `coffee` marks producing countries, listed first when picking an origin.
-- ---------------------------------------------------------------------------

create table public.countries (
  code    text primary key check (code ~ '^[A-Z]{2}$'),
  numeric text not null unique check (numeric ~ '^[0-9]{3}$'),
  name    text not null,
  coffee  boolean not null default false
);

insert into public.countries (code, numeric, name, coffee) values
  ('AD', '020', 'Andorra', false),
  ('AE', '784', 'Emiratos Árabes Unidos', false),
  ('AF', '004', 'Afganistán', false),
  ('AG', '028', 'Antigua y Barbuda', false),
  ('AI', '660', 'Anguila', false),
  ('AL', '008', 'Albania', false),
  ('AM', '051', 'Armenia', false),
  ('AO', '024', 'Angola', true),
  ('AQ', '010', 'Antártida', false),
  ('AR', '032', 'Argentina', false),
  ('AS', '016', 'Samoa Americana', false),
  ('AT', '040', 'Austria', false),
  ('AU', '036', 'Australia', true),
  ('AW', '533', 'Aruba', false),
  ('AX', '248', 'Islas Åland', false),
  ('AZ', '031', 'Azerbaiyán', false),
  ('BA', '070', 'Bosnia y Herzegovina', false),
  ('BB', '052', 'Barbados', false),
  ('BD', '050', 'Bangladesh', false),
  ('BE', '056', 'Bélgica', false),
  ('BF', '854', 'Burkina Faso', false),
  ('BG', '100', 'Bulgaria', false),
  ('BH', '048', 'Bahrein', false),
  ('BI', '108', 'Burundi', true),
  ('BJ', '204', 'Benín', true),
  ('BL', '652', 'Saint Barthélemy', false),
  ('BM', '060', 'Bermudas', false),
  ('BN', '096', 'Brunei Darussalam', false),
  ('BO', '068', 'Bolivia', true),
  ('BQ', '535', 'Bonaire, San Eustaquio y Saba', false),
  ('BR', '076', 'Brasil', true),
  ('BS', '044', 'Bahamas', false),
  ('BT', '064', 'Bután', false),
  ('BV', '074', 'Isla Bouvet', false),
  ('BW', '072', 'Botswana', false),
  ('BY', '112', 'Bielorrusia', false),
  ('BZ', '084', 'Belice', false),
  ('CA', '124', 'Canadá', false),
  ('CC', '166', 'Islas Cocos (Keeling)', false),
  ('CD', '180', 'República Democrática del Congo', true),
  ('CF', '140', 'República Centroafricana', true),
  ('CG', '178', 'Congo', true),
  ('CH', '756', 'Suiza', false),
  ('CI', '384', 'Costa de Marfil', true),
  ('CK', '184', 'Islas Cook', false),
  ('CL', '152', 'Chile', false),
  ('CM', '120', 'Camerún', true),
  ('CN', '156', 'China', true),
  ('CO', '170', 'Colombia', true),
  ('CR', '188', 'Costa Rica', true),
  ('CU', '192', 'Cuba', true),
  ('CV', '132', 'Cabo Verde', false),
  ('CW', '531', 'Curaçao', false),
  ('CX', '162', 'Isla de Navidad', false),
  ('CY', '196', 'Chipre', false),
  ('CZ', '203', 'República Checa', false),
  ('DE', '276', 'Alemania', false),
  ('DJ', '262', 'Yibuti', false),
  ('DK', '208', 'Dinamarca', false),
  ('DM', '212', 'Dominica', false),
  ('DO', '214', 'República Dominicana', true),
  ('DZ', '012', 'Argelia', false),
  ('EC', '218', 'Ecuador', true),
  ('EE', '233', 'Estonia', false),
  ('EG', '818', 'Egipto', false),
  ('EH', '732', 'Sahara Occidental', false),
  ('ER', '232', 'Eritrea', false),
  ('ES', '724', 'España', false),
  ('ET', '231', 'Etiopía', true),
  ('FI', '246', 'Finlandia', false),
  ('FJ', '242', 'Fiji', false),
  ('FK', '238', 'Islas Malvinas', false),
  ('FM', '583', 'Micronesia', false),
  ('FO', '234', 'Islas Feroe', false),
  ('FR', '250', 'Francia', false),
  ('GA', '266', 'Gabón', true),
  ('GB', '826', 'Reino Unido', false),
  ('GD', '308', 'Granada', false),
  ('GE', '268', 'Georgia', false),
  ('GF', '254', 'Guayana Francesa', false),
  ('GG', '831', 'Guernsey', false),
  ('GH', '288', 'Ghana', true),
  ('GI', '292', 'Gibraltar', false),
  ('GL', '304', 'Groenlandia', false),
  ('GM', '270', 'Gambia', false),
  ('GN', '324', 'Guinea', true),
  ('GP', '312', 'Guadalupe', false),
  ('GQ', '226', 'Guinea Ecuatorial', true),
  ('GR', '300', 'Grecia', false),
  ('GS', '239', 'Georgia del Sur y las Islas Sandwich del Sur', false),
  ('GT', '320', 'Guatemala', true),
  ('GU', '316', 'Guam', false),
  ('GW', '624', 'Guinea Bissau', false),
  ('GY', '328', 'Guyana', false),
  ('HK', '344', 'Hong Kong', false),
  ('HM', '334', 'Heard e Islas McDonald', false),
  ('HN', '340', 'Honduras', true),
  ('HR', '191', 'Croacia', false),
  ('HT', '332', 'Haití', true),
  ('HU', '348', 'Hungría', false),
  ('ID', '360', 'Indonesia', true),
  ('IE', '372', 'Irlanda', false),
  ('IL', '376', 'Israel', false),
  ('IM', '833', 'Isla de Man', false),
  ('IN', '356', 'India', true),
  ('IO', '086', 'Territorio Británico del Océano Índico', false),
  ('IQ', '368', 'Iraq', false),
  ('IR', '364', 'Irán', false),
  ('IS', '352', 'Islandia', false),
  ('IT', '380', 'Italia', false),
  ('JE', '832', 'Jersey', false),
  ('JM', '388', 'Jamaica', true),
  ('JO', '400', 'Jordania', false),
  ('JP', '392', 'Japón', false),
  ('KE', '404', 'Kenia', true),
  ('KG', '417', 'Kirguistán', false),
  ('KH', '116', 'Camboya', false),
  ('KI', '296', 'Kiribati', false),
  ('KM', '174', 'Comoras', false),
  ('KN', '659', 'Saint Kitts y Nevis', false),
  ('KP', '408', 'Corea del Norte', false),
  ('KR', '410', 'Corea del Sur', false),
  ('KW', '414', 'Kuwait', false),
  ('KY', '136', 'Islas Caimán', false),
  ('KZ', '398', 'Kazajistán', false),
  ('LA', '418', 'Laos', true),
  ('LB', '422', 'Líbano', false),
  ('LC', '662', 'Santa Lucía', false),
  ('LI', '438', 'Liechtenstein', false),
  ('LK', '144', 'Sri Lanka', true),
  ('LR', '430', 'Liberia', true),
  ('LS', '426', 'Lesoto', false),
  ('LT', '440', 'Lituania', false),
  ('LU', '442', 'Luxemburgo', false),
  ('LV', '428', 'Letonia', false),
  ('LY', '434', 'Libia', false),
  ('MA', '504', 'Marruecos', false),
  ('MC', '492', 'Mónaco', false),
  ('MD', '498', 'Moldavia', false),
  ('ME', '499', 'Montenegro', false),
  ('MF', '663', 'Saint Martin (francesa)', false),
  ('MG', '450', 'Madagascar', true),
  ('MH', '584', 'Islas Marshall', false),
  ('MK', '807', 'Macedonia del Norte', false),
  ('ML', '466', 'Malí', false),
  ('MM', '104', 'Myanmar', true),
  ('MN', '496', 'Mongolia', false),
  ('MO', '446', 'Macao', false),
  ('MP', '580', 'Islas Marianas del Norte', false),
  ('MQ', '474', 'Martinica', false),
  ('MR', '478', 'Mauritania', false),
  ('MS', '500', 'Montserrat', false),
  ('MT', '470', 'Malta', false),
  ('MU', '480', 'Mauricio', false),
  ('MV', '462', 'Maldivas', false),
  ('MW', '454', 'Malaui', true),
  ('MX', '484', 'México', true),
  ('MY', '458', 'Malasia', true),
  ('MZ', '508', 'Mozambique', false),
  ('NA', '516', 'Namibia', false),
  ('NC', '540', 'Nueva Caledonia', false),
  ('NE', '562', 'Níger', false),
  ('NF', '574', 'Isla Norfolk', false),
  ('NG', '566', 'Nigeria', true),
  ('NI', '558', 'Nicaragua', true),
  ('NL', '528', 'Países Bajos', false),
  ('NO', '578', 'Noruega', false),
  ('NP', '524', 'Nepal', true),
  ('NR', '520', 'Nauru', false),
  ('NU', '570', 'Niue', false),
  ('NZ', '554', 'Nueva Zelanda', false),
  ('OM', '512', 'Omán', false),
  ('PA', '591', 'Panamá', true),
  ('PE', '604', 'Perú', true),
  ('PF', '258', 'Polinesia Francesa', false),
  ('PG', '598', 'Papua Nueva Guinea', true),
  ('PH', '608', 'Filipinas', true),
  ('PK', '586', 'Pakistán', false),
  ('PL', '616', 'Polonia', false),
  ('PM', '666', 'San Pedro y Miquelón', false),
  ('PN', '612', 'Pitcairn', false),
  ('PR', '630', 'Puerto Rico', true),
  ('PS', '275', 'Palestina', false),
  ('PT', '620', 'Portugal', false),
  ('PW', '585', 'Palau', false),
  ('PY', '600', 'Paraguay', true),
  ('QA', '634', 'Catar', false),
  ('RE', '638', 'Reunión', false),
  ('RO', '642', 'Rumanía', false),
  ('RS', '688', 'Serbia', false),
  ('RU', '643', 'Rusia', false),
  ('RW', '646', 'Ruanda', true),
  ('SA', '682', 'Arabia Saudita', false),
  ('SB', '090', 'Islas Salomón', false),
  ('SC', '690', 'Seychelles', false),
  ('SD', '729', 'Sudán', false),
  ('SE', '752', 'Suecia', false),
  ('SG', '702', 'Singapur', false),
  ('SH', '654', 'Santa Helena, Ascensión y Tristán de Acuña', false),
  ('SI', '705', 'Eslovenia', false),
  ('SJ', '744', 'Svalbard y Jan Mayen', false),
  ('SK', '703', 'Eslovaquia', false),
  ('SL', '694', 'Sierra Leona', true),
  ('SM', '674', 'San Marino', false),
  ('SN', '686', 'Senegal', false),
  ('SO', '706', 'Somalia', false),
  ('SR', '740', 'Suriname', false),
  ('SS', '728', 'Sudán del Sur', false),
  ('ST', '678', 'Santo Tomé y Príncipe', false),
  ('SV', '222', 'El Salvador', true),
  ('SX', '534', 'Sint Maarten (neerlandesa)', false),
  ('SY', '760', 'Siria', false),
  ('SZ', '748', 'Esuatini', false),
  ('TC', '796', 'Islas Turcas y Caicos', false),
  ('TD', '148', 'Chad', false),
  ('TF', '260', 'Tierras Australes Francesas', false),
  ('TG', '768', 'Togo', true),
  ('TH', '764', 'Tailandia', true),
  ('TJ', '762', 'Tayikistán', false),
  ('TK', '772', 'Tokelau', false),
  ('TL', '626', 'Timor-Leste', true),
  ('TM', '795', 'Turkmenistán', false),
  ('TN', '788', 'Túnez', false),
  ('TO', '776', 'Tonga', false),
  ('TR', '792', 'Turquía', false),
  ('TT', '780', 'Trinidad y Tobago', false),
  ('TV', '798', 'Tuvalu', false),
  ('TW', '158', 'Taiwán', true),
  ('TZ', '834', 'Tanzania', true),
  ('UA', '804', 'Ucrania', false),
  ('UG', '800', 'Uganda', true),
  ('UM', '581', 'Islas Ultramarinas Menores de los Estados Unidos', false),
  ('US', '840', 'Estados Unidos', true),
  ('UY', '858', 'Uruguay', false),
  ('UZ', '860', 'Uzbekistán', false),
  ('VA', '336', 'Santa Sede', false),
  ('VC', '670', 'San Vicente y las Granadinas', false),
  ('VE', '862', 'Venezuela', true),
  ('VG', '092', 'Islas Vírgenes británicas', false),
  ('VI', '850', 'Islas Vírgenes de los Estados Unidos', false),
  ('VN', '704', 'Vietnam', true),
  ('VU', '548', 'Vanuatu', false),
  ('WF', '876', 'Wallis y Futuna', false),
  ('WS', '882', 'Samoa', false),
  ('XK', '983', 'Kosovo', false),
  ('YE', '887', 'Yemen', true),
  ('YT', '175', 'Mayotte', false),
  ('ZA', '710', 'Sudáfrica', false),
  ('ZM', '894', 'Zambia', true),
  ('ZW', '716', 'Zimbabue', true);

alter table public.countries enable row level security;
create policy "Anyone signed in reads countries" on public.countries for select to authenticated using (true);
revoke all on public.countries from anon, authenticated;
grant select on public.countries to authenticated;

-- ---------------------------------------------------------------------------
-- bags.origin_countries replaces bags.origin_country
-- ---------------------------------------------------------------------------

alter table public.bags add column origin_countries text[] not null default '{}';

-- "Brasil - Colombia" → {BR, CO}: split on - , / + "y", match names ignoring case and accents.
update public.bags b
set origin_countries = coalesce((
  select array_agg(distinct c.code order by c.code)
  from regexp_split_to_table(b.origin_country, '\s*(?:,|/|\+|\s-\s|\s+y\s+)\s*') as part
  join public.countries c on public.normalize_name(c.name) = public.normalize_name(part)
), '{}')
where coalesce(btrim(b.origin_country), '') <> '';

-- Don't lose anything: stop if some old text didn't map to a country.
do $$
declare
  unmapped text;
begin
  select string_agg(distinct b.origin_country, '; ') into unmapped
  from public.bags b
  where coalesce(btrim(b.origin_country), '') <> ''
    and cardinality(b.origin_countries) <> (
      select count(*) from regexp_split_to_table(b.origin_country, '\s*(?:,|/|\+|\s-\s|\s+y\s+)\s*') p where btrim(p) <> ''
    );
  if unmapped is not null then
    raise exception 'Origin countries that did not map: %', unmapped;
  end if;
end;
$$;

-- Only real countries (an array can't have a foreign key, so a trigger checks it).
create function public.bags_check_origin_countries()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  unknown text;
begin
  select string_agg(o.code, ', ') into unknown
  from unnest(new.origin_countries) as o(code)
  where not exists (select 1 from public.countries c where c.code = o.code);
  if unknown is not null then
    raise exception 'Unknown country code: %', unknown using errcode = '23503';
  end if;
  new.origin_countries := array(select distinct x from unnest(new.origin_countries) x order by x);
  return new;
end;
$$;

create trigger bags_check_origin_countries before insert or update of origin_countries on public.bags
  for each row execute function public.bags_check_origin_countries();

-- Search: the countries' names (in Spanish) instead of the old text.
create or replace function public.bags_set_search()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  roaster_name text;
  country_names text;
begin
  select r.name into roaster_name from public.roasters r where r.id = new.roaster_id;
  select string_agg(c.name, ' ') into country_names from public.countries c where c.code = any (new.origin_countries);

  new.search :=
    setweight(to_tsvector('public.es_unaccent', concat_ws(' ', new.name, roaster_name)), 'A') ||
    setweight(to_tsvector('public.es_unaccent', concat_ws(' ',
      country_names, new.origin_region, new.farm, array_to_string(new.varieties, ' '))), 'B') ||
    setweight(to_tsvector('public.es_unaccent', concat_ws(' ',
      array_to_string(new.label_notes, ' '), array_to_string(new.flavor_tags, ' '), new.notes)), 'C');
  new.search_text := public.normalize_name(concat_ws(' ',
    new.name, roaster_name, country_names, new.origin_region, new.farm,
    array_to_string(new.varieties, ' ')));
  return new;
end;
$$;

-- The summary view and its search change shape: recreate them without the old column.
drop function public.search_bags(text);
drop view public.bag_summary;
alter table public.bags drop column origin_country;

create view public.bag_summary
with (security_invoker = true)
as
select
  b.id, b.user_id, b.name, b.photo_path, b.roaster_id, r.name as roaster_name,
  b.origin_countries, b.origin_region, b.farm, b.varieties, b.process, b.roast_level, b.altitude_m,
  b.label_notes, b.opened_at, b.finished_at, b.finish_prompt_snoozed_until,
  b.rating, b.flavor_tags, b.notes, b.would_buy_again, b.created_at, b.updated_at,
  coalesce(c.cup_count, 0) as cup_count,
  coalesce(c.tasting_count, 0) as tasting_count,
  c.last_cup_at,
  b.coffee_id,
  g.coffee_bag_number,
  g.coffee_bag_count
from public.bags b
left join public.roasters r on r.id = b.roaster_id
left join lateral (
  select count(*)::int as cup_count,
         (count(*) filter (where cu.is_tasting))::int as tasting_count,
         max(cu.drunk_at) as last_cup_at
  from public.cups cu
  where cu.bag_id = b.id
) c on true
cross join lateral (
  select (count(*) filter (where (s.opened_at, s.id) <= (b.opened_at, b.id)))::int as coffee_bag_number,
         count(*)::int as coffee_bag_count
  from public.bags s
  where s.user_id = b.user_id and s.coffee_id = b.coffee_id
) g;

create function public.search_bags(q text)
returns setof public.bag_summary
language sql
stable
security invoker
set search_path = ''
as $$
  select s.*
  from public.bag_summary s
  join public.bags b on b.id = s.id
  where coalesce(btrim(q), '') = ''
     or b.search @@ websearch_to_tsquery('public.es_unaccent', q)
     or public.normalize_name(q) operator(extensions.<%) b.search_text;
$$;

revoke all on public.bag_summary from anon, authenticated;
grant select on public.bag_summary to authenticated;
revoke execute on function public.search_bags(text) from public, anon;
grant execute on function public.search_bags(text) to authenticated;

-- Rebuild every bag's search document with the country names.
update public.bags set origin_countries = origin_countries;
