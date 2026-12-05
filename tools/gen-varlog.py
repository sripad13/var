# Generates data/varlog/mwNN.js from rows transcribed from the Premier League's official
# "Key Match Incidents" PDFs. Facts only: incident, time, whether VAR overturned, VAR outcome.
# The panel's correct/incorrect ratings are deliberately NOT stored.
import json, re

N = 'No VAR change'
def R(h, a, t, time, ov=False, note=N):
    return (h, a, t, time, ov, note)

SRC = {
 1: ('Premier League KMI report, Match Round 1', 'https://resources.premierleague.pulselive.com/premierleague/document/2026/09/01/8dccf360-66f1-48c8-a8ea-d24e2f5ed3ae/2026-27-KMI-Panel-Matchweek-1.pdf'),
 2: ('Premier League KMI report, Match Round 2', 'https://resources.premierleague.pulselive.com/premierleague/document/2026/09/08/fb9baf79-2494-4e7a-b413-cdb8afb950ae/2026-27-KMI-Match-Round-2-decisions.pdf'),
 3: ('Premier League KMI report, Match Round 3', 'https://resources.premierleague.pulselive.com/premierleague/document/2026/09/15/97cb02ab-c91e-47b9-b425-a498cae9146c/2026-27-KMI-Match-Round-3-decisions.pdf'),
 5: ('Premier League KMI report, Match Round 5', 'https://resources.premierleague.pulselive.com/premierleague/document/2026/09/30/04796440-8d98-4d21-bd03-c57c8be43ae7/2026-27-KMI-Match-Round-5-decisions-a.pdf'),
 8: ('Premier League KMI report, Match Round 8', 'https://resources.premierleague.pulselive.com/premierleague/document/2026/11/03/e73d1770-d562-4fdb-83f3-23fb576a2932/2026-27-KMI-Match-Round-8-decisions.pdf'),
 9: ('Premier League KMI report, Match Round 9', 'https://resources.premierleague.pulselive.com/premierleague/document/2026/11/10/1512901c-6615-403d-8d14-ed9e8395f30a/2026-27-KMI-Match-Round-9-decisions.pdf'),
 10: ('Premier League KMI report, Match Round 10', 'https://resources.premierleague.pulselive.com/premierleague/document/2026/11/17/a6cde028-29a2-4c50-8a3e-f1f9f7be4018/2026-27-KMI-Match-Round-10-decisions.pdf'),
}

ROUNDS = {}

ROUNDS[1] = [
 R('Arsenal','Coventry City','No penalty: handball appeal vs Van Ewijk (COV)','37:21'),
 R('Arsenal','Coventry City','Goal awarded: White (ARS) onside','48:15'),
 R('Hull City','Manchester United','No penalty: handball appeal vs Mazraoui (MUN)','74:35'),
 R('Everton','Crystal Palace','No penalty: challenge by Canvot (CRY) on Branthwaite (EVE)','23:57'),
 R('Everton','Crystal Palace','No penalty: handball appeal vs Richards (CRY)','41:42'),
 R('Nottingham Forest','Leeds United','No sending off: challenge by Aina (NFO) on Justin (LDS)','16:42'),
 R('Nottingham Forest','Leeds United','Goal not awarded: Wilson (LDS) offside','25:00'),
 R('Ipswich Town','Sunderland','No penalty: handball appeal vs Xhaka (SUN)','64:41'),
 R('Brentford','Tottenham Hotspur','No penalty: handball appeal vs Gallagher (TOT)','03:10'),
 R('Brentford','Tottenham Hotspur','No penalty: challenge by Senesi (TOT) on Collins (BRE)','46:56'),
 R('Brentford','Tottenham Hotspur','No penalty: handball appeal vs van Hecke (TOT)','52:45'),
 R('Brentford','Tottenham Hotspur','Penalty awarded: challenge by Bentancur (TOT) on Schade (BRE)','52:49'),
 R('Brighton & Hove Albion','Aston Villa','Goal awarded: Rutter (BHA) onside','17:23'),
 R('Brighton & Hove Albion','Aston Villa','Goal awarded: challenge by Ayari (BHA) on Gomes (AVL)','30:32'),
 R('Brighton & Hove Albion','Aston Villa','No sending off: actions of Gomes (AVL) on Rutter (BHA)','37:20',True,'Overturned after review: red card awarded'),
 R('Brighton & Hove Albion','Aston Villa','No penalty: handball appeal vs Torres (AVL)','53:37'),
 R('Brighton & Hove Albion','Aston Villa','Goal not awarded: Kostoulas (BHA) offside','64:46'),
 R('Brighton & Hove Albion','Aston Villa','No penalty: challenge by McGinn (AVL) on Osman (BHA)','78:53',False,'Reviewed, on-field call stood'),
 R('Manchester City','Bournemouth','No penalty: challenge by Smith (BOU) on Semenyo (MCI)','27:20'),
 R('Manchester City','Bournemouth','No penalty: challenge by Scott (BOU) on Lewis (MCI)','45:00+0:55'),
 R('Manchester City','Bournemouth','Goal not awarded: Gvardiol (MCI) offside','90:00+0:30',True,'Overturned after review: goal awarded'),
 R('Newcastle United','Liverpool','No penalty: challenge by Jacquet (LIV) on Osula (NEW)','23:40'),
 R('Newcastle United','Liverpool','No penalty: handball appeal vs Thiaw (NEW)','77:12'),
 R('Newcastle United','Liverpool','Penalty awarded: challenge by Hall (NEW) on Munoz (LIV)','90:00+5:09'),
 R('Fulham','Chelsea','No DOGSO dismissal: challenge by Colwill (CHE) on Bobb (FUL)','04:04'),
 R('Fulham','Chelsea','No sending off: challenge by Lavia (CHE) on Bassey (FUL)','11:14'),
 R('Fulham','Chelsea','No penalty: handball appeal vs Robinson (FUL)','18:52'),
 R('Fulham','Chelsea','Goal awarded: Pedro (CHE) onside','48:33'),
 R('Fulham','Chelsea','Goal not awarded: Quenda (CHE) offside','89:56'),
]

ROUNDS[2] = [
 R('Crystal Palace','Manchester City','No penalty: handball appeal vs Strand Larsen (CRY)','05:59'),
 R('Liverpool','Nottingham Forest','Goal awarded: Jesus (NFO) onside','23:30'),
 R('Liverpool','Nottingham Forest','Goal awarded: Frimpong (LIV) onside','31:50',True,'Goal disallowed after review'),
 R('Liverpool','Nottingham Forest','Penalty awarded: challenge by Alisson (LIV) on Williams (NFO)','67:43'),
 R('Bournemouth','Everton','No penalty: challenge by Tavernier (BOU) on Tarkowski (EVE)','17:07'),
 R('Bournemouth','Everton','No penalty: challenge by Hill (BOU) on Dewsbury-Hall (EVE)','54:09'),
 R('Bournemouth','Everton','No penalty: handball appeal vs Scott (BOU)','73:55'),
 R('Coventry City','Hull City','No penalty: challenge by Thomas (COV) on Stroud (HUL)','23:01'),
 R('Tottenham Hotspur','Newcastle United','No penalty: challenge by Thiaw (NEW) on Marmoush (TOT)','46:44'),
 R('Tottenham Hotspur','Newcastle United','Goal awarded: Dedic (NEW) onside','61:08'),
 R('Tottenham Hotspur','Newcastle United','Goal awarded: Wissa (NEW) onside','71:53'),
 R('Tottenham Hotspur','Newcastle United','No penalty: handball appeal vs Botman (NEW)','84:20'),
 R('Chelsea','Brighton & Hove Albion','Goal awarded: Kostoulas (BHA) onside','34:48'),
 R('Chelsea','Brighton & Hove Albion','No DOGSO dismissal: challenge by Dunk (BHA) on Pedro (CHE)','69:20'),
 R('Leeds United','Brentford','No penalty: handball appeal vs Kayode (BRE)','65:20'),
 R('Leeds United','Brentford','No penalty: challenge by Bogle (LDS) on Schade (BRE)','65:37'),
 R('Manchester United','Ipswich Town','No sending off: challenge by Fatawu (IPS) on Mbuemo (MUN)','35:59'),
 R('Manchester United','Ipswich Town','No penalty: challenge by O\'Shea (IPS) on Tielemans (MUN)','42:34'),
 R('Manchester United','Ipswich Town','Goal awarded: handball appeal vs Maguire (MUN)','55:55'),
 R('Manchester United','Ipswich Town','Penalty awarded: challenge by Greaves (IPS) on Cunha (MUN)','58:36'),
 R('Aston Villa','Arsenal','No second caution: challenge by Tzolis (ARS) on McGinn (AVL)','35:13',False,'No VAR review'),
 R('Aston Villa','Arsenal','No penalty: challenge by Torres (AVL) on Calafiori (ARS)','40:14'),
 R('Aston Villa','Arsenal','Penalty awarded: challenge by Maatsen (AVL) on Saka (ARS)','53:43',True,'Overturned after review: free kick (outside the area)'),
 R('Aston Villa','Arsenal','No penalty: challenge by Kamara (AVL) on Havertz (ARS)','66:48'),
 R('Aston Villa','Arsenal','No penalty: challenge by White (ARS) on Maatsen (AVL)','67:54'),
 R('Aston Villa','Arsenal','No penalty: challenge by Maatsen (AVL) on Guimaraes (ARS)','90:00+7:27'),
 R('Aston Villa','Arsenal','No second caution: challenge by Maatsen (AVL) on Guimaraes (ARS)','90:00+7:28',False,'No VAR review'),
]

ROUNDS[3] = [
 R('Ipswich Town','Liverpool','Goal not awarded: Isak (LIV) offside','32:37'),
 R('Ipswich Town','Liverpool','No penalty: challenge by Fatawu (IPS) on Gakpo (LIV)','44:56'),
 R('Ipswich Town','Liverpool','No penalty: challenge by Davis (IPS) on Szoboszlai (LIV), offside decision','67:07',True,'Overturned after review: offside, no penalty'),
 R('Newcastle United','Bournemouth','No sending off: challenge by Elanga (NEW) on Silva (BOU)','27:31'),
 R('Newcastle United','Bournemouth','Goal awarded: Botman (NEW) onside','87:33'),
 R('Brentford','Sunderland','No penalty: challenge by Meunier (SUN) on Collins (BRE)','04:53'),
 R('Brentford','Sunderland','Goal awarded: Danso (SUN) offside, line of vision','06:22',True,'Goal disallowed after review'),
 R('Brentford','Sunderland','No penalty: challenge by Kayode (BRE) on Sadiki (SUN)','37:58'),
 R('Brentford','Sunderland','Goal not awarded: challenge by Anthony (BRE) on Roefs (SUN)','69:37'),
 R('Brentford','Sunderland','Penalty awarded: challenge by Lewis-Potter (BRE) on Isidor (SUN)','79:02'),
 R('Nottingham Forest','Tottenham Hotspur','No penalty: handball appeal vs Aina (NFO)','08:29'),
 R('Nottingham Forest','Tottenham Hotspur','No penalty: challenge by Kudus (TOT) on Williams (NFO)','64:20'),
 R('Nottingham Forest','Tottenham Hotspur','Goal awarded: handball appeal vs Williams (NFO)','65:00',True,'Goal disallowed after review'),
 R('Nottingham Forest','Tottenham Hotspur','No penalty: challenge by Bentancur (TOT) on Jesus (NFO)','71:42'),
 R('Manchester City','Coventry City','No penalty: handball appeal vs Onyeka (COV)','12:12'),
 R('Fulham','Crystal Palace','Goal awarded: Kamada (CRY) onside','13:25',True,'Goal disallowed after review'),
 R('Brighton & Hove Albion','Leeds United','Goal awarded: Calvert-Lewin (LDS) onside','14:39'),
 R('Brighton & Hove Albion','Leeds United','No penalty: handball appeal vs Justin (LDS)','36:18'),
 R('Brighton & Hove Albion','Leeds United','Goal not awarded: Tanaka (LDS) offside','49:05'),
 R('Brighton & Hove Albion','Leeds United','No penalty: challenge by Elvedi (LDS) on Yalcouye (BHA)','73:55'),
 R('Hull City','Aston Villa','No penalty: challenge by Mendy (HUL) on Jackson (AVL)','45:00+0:44'),
 R('Hull City','Aston Villa','No penalty: challenge by Mendy (HUL) on Cash (AVL)','58:51'),
 R('Everton','Manchester United','No penalty: challenge by Johnson (EVE) on Martinez (MUN)','34:28'),
 R('Everton','Manchester United','No penalty: challenge by Tarkowski (EVE) on Cunha (MUN)','60:56'),
 R('Everton','Manchester United','Goal awarded: Sesko (MUN) onside','87:10'),
 R('Arsenal','Chelsea','No sending off: actions of Gabriel (ARS) on Martinez (CHE)','04:19'),
 R('Arsenal','Chelsea','Goal awarded: Konsa (ARS) onside','11:11',True,'Goal disallowed after review'),
 R('Arsenal','Chelsea','Goal awarded: Havertz (ARS) onside','24:19'),
]

# Round 5: one source row ("Struijk (LDS) offside", Brighton v Arsenal, 56:21) names a Leeds player in a
# match that did not involve Leeds, so it is left out until it can be checked. 26 of 27 rows are included.
ROUNDS[5] = [
 R('Brentford','Chelsea','No penalty: challenge by Fofana (CHE) on Schade (BRE)','01:42'),
 R('Brentford','Chelsea','No penalty: challenge by Sangare (BRE) on Barco (CHE)','75:38'),
 R('Brentford','Chelsea','Goal awarded: Schade (BRE) onside','81:56'),
 R('Brentford','Chelsea','Goal awarded: Schade (BRE) onside','90:00+3:52'),
 R('Tottenham Hotspur','Aston Villa','No penalty: handball appeal vs Wan-Bissaka (AVL)','33:27'),
 R('Tottenham Hotspur','Aston Villa','Goal awarded: Robertson (TOT) onside','59:18',True,'Goal disallowed after review'),
 R('Tottenham Hotspur','Aston Villa','Goal awarded: Kudus (TOT) onside','85:46'),
 R('Everton','Ipswich Town','Goal awarded: Johnson (EVE) offside, not interfering with an opponent','57:19',True,'Goal disallowed after review'),
 R('Everton','Ipswich Town','Second caution given: actions of Fatawu (IPS)','66:16'),
 R('Brighton & Hove Albion','Arsenal','No penalty: challenge by Calafiori (ARS) on Kadioglu (BHA)','52:15'),
 R('Newcastle United','Hull City','No penalty: challenge by Giles (HUL) on Murphy (NEW)','15:57'),
 R('Newcastle United','Hull City','No sending off: challenge by Belloumi (HUL) on Willock (NEW)','38:53'),
 R('Newcastle United','Hull City','Penalty awarded: challenge by Thomas (HUL) on Murphy (NEW)','44:41'),
 R('Nottingham Forest','Coventry City','No penalty: challenge by Onyeka (COV) on Gibbs-White (NFO)','84:35'),
 R('Nottingham Forest','Coventry City','Goal awarded: challenge by Jesus (NFO) on Yirenkyi (COV)','85:56',True,'Goal disallowed after review'),
 R('Manchester City','Sunderland','No penalty: handball appeal vs Guehi (MCI)','06:41'),
 R('Manchester City','Sunderland','Goal awarded: Meunier (SUN) onside','32:35'),
 R('Manchester City','Sunderland','Goal awarded: handball appeal vs Guehi (MCI)','42:41'),
 R('Manchester City','Sunderland','No penalty: handball appeal vs Anderson (MCI)','54:33'),
 R('Manchester City','Sunderland','Goal awarded: Angulo (SUN) onside','58:41'),
 R('Manchester City','Sunderland','No penalty: challenge by Methalie (SUN) on Semenyo (MCI)','78:54'),
 R('Manchester City','Sunderland','Goal not awarded: Gvardiol (MCI) offside','80:58',True,'Overturned after review: goal awarded'),
 R('Leeds United','Crystal Palace','No penalty: handball appeal vs Mitchell (CRY)','28:12'),
 R('Leeds United','Crystal Palace','Goal awarded: Khalaili (CRY) onside','51:15',True,'Goal disallowed after review'),
 R('Leeds United','Crystal Palace','No penalty: challenge by Ampadu (LDS) on Kamada (CRY)','69:59'),
 R('Fulham','Manchester United','No penalty: handball appeal vs Bassey (FUL)','85:24'),
]

# Round 8 read from the PDF table. Times written with a dot in the source are normalised to colons.
ROUNDS[8] = [
 R('Ipswich Town','Nottingham Forest','Goal awarded: challenge by Gibbs-White (NFO) on O\'Shea (IPS)','12:11'),
 R('Ipswich Town','Nottingham Forest','No DOGSO dismissal: challenge by Diop (IPS) on McAtee (NFO)','47:21'),
 R('Aston Villa','Manchester City','No penalty: challenge by Gomes (AVL) on Fernandez (MCI)','18:22'),
 R('Aston Villa','Manchester City','No penalty: challenge by Anderson (MCI) on Manzambi (AVL)','29:23'),
 R('Aston Villa','Manchester City','No penalty: challenge by Maatsen (AVL) on Ndiaye (MCI)','30:25'),
 R('Aston Villa','Manchester City','No red card: challenge by Anderson (MCI) on Gomes (AVL)','73:22'),
 R('Coventry City','Fulham','No penalty: challenge by Thomas-Asante (COV) on Bassey (FUL)','45:00+0:42'),
 R('Coventry City','Fulham','No penalty: handball appeal vs Charles (FUL)','90:00+1:30'),
 R('Arsenal','Everton','No penalty: handball appeal vs Garner (EVE)','18:58'),
 R('Arsenal','Everton','Goal awarded: White (ARS) onside','67:58'),
 R('Chelsea','Tottenham Hotspur','No penalty: challenge by Colwill (CHE) on van de Ven (TOT)','54:15'),
 R('Chelsea','Tottenham Hotspur','No red card: actions of Palmer (CHE) on Fernandes (TOT)','69:37'),
 R('Chelsea','Tottenham Hotspur','Goal awarded: challenge by van Hecke (TOT) on Penders (CHE)','76:20'),
 R('Chelsea','Tottenham Hotspur','Second yellow card: challenge by Palmer (CHE) on Gallagher (TOT)','79:31'),
 R('Chelsea','Tottenham Hotspur','No penalty: challenge by Caicedo (CHE) on Solanke (TOT)','84:26'),
 R('Hull City','Brentford','Penalty awarded: challenge by Hickey (BRE) on Iroegbunam (HUL)','21:59'),
 R('Hull City','Brentford','No penalty: challenge by van den Berg (BRE) on Slater (HUL)','31:36'),
 R('Hull City','Brentford','No penalty: challenge by Sangare (BRE) on Belloumi (HUL)','60:20'),
 R('Liverpool','Brighton & Hove Albion','No penalty: handball appeal vs Mac Allister (LIV)','61:33'),
 R('Liverpool','Brighton & Hove Albion','No penalty: challenge by Jacquet (LIV) on Kostoulas (BHA)','82:04'),
 R('Manchester United','Bournemouth','Goal awarded: Hill (BOU) offside, not interfering','37:40'),
 R('Manchester United','Bournemouth','No penalty: challenge by Silva (BOU) on Amad (MUN)','45:00+0:25'),
 R('Manchester United','Bournemouth','Goal not awarded: Evanilson (BOU) offside','45:22'),
 R('Manchester United','Bournemouth','No penalty: challenge by Adams (BOU) on Mbeumo (MUN)','59:17'),
 R('Manchester United','Bournemouth','No penalty: handball appeal vs Evanilson (BOU)','72:54'),
 R('Crystal Palace','Newcastle United','No penalty: challenge by Schar (NEW) on Kamada (CRY)','17:38'),
 R('Crystal Palace','Newcastle United','Goal awarded: Willock (NEW) onside','51:08',True,'Goal disallowed after review (factual offside)'),
 R('Sunderland','Leeds United','No red card: challenge by Bogle (LDS) on Mandava (SUN)','66:10'),
 R('Sunderland','Leeds United','No penalty: challenge by Roefs (SUN) on Calvert-Lewin (LDS)','75:44'),
 R('Sunderland','Leeds United','No penalty: handball appeal vs Tanaka (LDS)','83:28'),
]

# Round 9 read from the PDF table (40 rows, 7 VAR overturns).
ROUNDS[9] = [
 R("Chelsea","Manchester United","No goal: Estevao (CHE) offside",'14:20'),
 R("Chelsea","Manchester United","No penalty: challenge by Caicedo (CHE) on Maguire (MUN)",'30:15'),
 R("Chelsea","Manchester United","Goal awarded: Cunha (MUN) onside",'33:25',True,"Goal disallowed for factual offside"),
 R("Chelsea","Manchester United","Penalty not awarded: challenge by Martinez (MUN) on Fofana (CHE)",'59:58',True,"Penalty given after review (clear and obvious error)"),
 R("Chelsea","Manchester United","No second yellow: challenge by Martinez (MUN) on Fofana (CHE)",'59:58'),
 R("Chelsea","Manchester United","Goal awarded: Estevao (CHE) onside",'70:34',True,"Goal disallowed for factual offside"),
 R("Bournemouth","Leeds United","Goal awarded: handball appeal against Calvert-Lewin (LDS)",'10:53',True,"Goal disallowed for factual handball"),
 R("Coventry City","Sunderland","No red card: challenge by Torp (COV) on Rigg (SUN)",'06:08'),
 R("Coventry City","Sunderland","No red card: actions of Sangulo (SUN) on Sakamoto (COV)",'42:48'),
 R("Coventry City","Sunderland","No penalty: handball appeal against Pinnock (COV)",'61:59',True,"Penalty given after review (clear and obvious error)"),
 R("Coventry City","Sunderland","Second yellow given: challenge by Alderete (SUN) on Rudoni (COV)",'90:00+8:15'),
 R("Manchester City","Brighton & Hove Albion","No penalty: handball appeal against Gomez (BHA)",'08:18'),
 R("Manchester City","Brighton & Hove Albion","No penalty: handball appeal against Dunk (BHA)",'14:49'),
 R("Manchester City","Brighton & Hove Albion","No penalty: handball appeal against Vuskovic (BHA)",'43:10'),
 R("Manchester City","Brighton & Hove Albion","No penalty: handball appeal against Dunk (BHA)",'45:00+1:08'),
 R("Brentford","Nottingham Forest","No penalty: handball appeal against Ajer (BRE)",'09:02'),
 R("Brentford","Nottingham Forest","Goal awarded: challenge by Thiago (BRE) on Cunha (NFO)",'29:02'),
 R("Hull City","Ipswich Town","No penalty: handball appeal against Egan (HUL)",'17:31'),
 R("Hull City","Ipswich Town","No penalty: challenge by Mendy (HUL) on O'Shea (IPS)",'17:31'),
 R("Hull City","Ipswich Town","No penalty: challenge by Mendy (HUL) on O'Shea (IPS)",'20:19'),
 R("Hull City","Ipswich Town","No goal: challenge by Fatawu (IPS) on McBurnie (HUL)",'33:17'),
 R("Hull City","Ipswich Town","No penalty: challenge by Mendy (HUL) on Emersonn (IPS)",'53:00'),
 R("Hull City","Ipswich Town","No penalty: challenge by Giles (HUL) on Daizen (IPS)",'72:19'),
 R("Tottenham Hotspur","Crystal Palace","No red card: challenge by Mateta (CRY) on Van de Ven (TOT)",'10:26',True,"Red card given after review (clear and obvious error)"),
 R("Tottenham Hotspur","Crystal Palace","No goal: Kudus (TOT) offside",'84:17'),
 R("Aston Villa","Fulham","No penalty: challenge by Robinson (FUL) on Alysson (AVL)",'05:31'),
 R("Aston Villa","Fulham","No penalty: handball appeal against Berge (FUL)",'11:45',True,"Penalty given after review (clear and obvious error)"),
 R("Aston Villa","Fulham","Goal awarded: challenge by Charles (FUL) on Suzuki (AVL)",'63:50'),
 R("Aston Villa","Fulham","No penalty: handball appeal against Berge (FUL)",'90:00+3:49'),
 R("Liverpool","Arsenal","No penalty: challenge by Timber (ARS) on Isak (LIV)",'19:57'),
 R("Liverpool","Arsenal","No DOGSO red card: challenge by Timber (ARS) on Isak (LIV)",'19:57'),
 R("Liverpool","Arsenal","No penalty: challenge by Timber (ARS) on MacAllister (LIV)",'28:21'),
 R("Liverpool","Arsenal","No penalty: challenge by Tzolis (ARS) on Gakpo (LIV)",'28:35'),
 R("Liverpool","Arsenal","No penalty: handball appeal against Timber (ARS)",'34:06'),
 R("Liverpool","Arsenal","No second yellow: actions of Madueke (ARS) on MacAllister (LIV)",'78:12'),
 R("Liverpool","Arsenal","No red card: actions of Madueke (ARS) on MacAllister (LIV)",'78:12'),
 R("Newcastle United","Everton","Goal awarded: Barry (EVE) onside",'48:22'),
 R("Newcastle United","Everton","Goal awarded: challenge by Barry (EVE) on Schar (NEW)",'48:22'),
 R("Newcastle United","Everton","No penalty: challenge by Rohl (EVE) on Hall (NEW)",'68:12'),
 R("Newcastle United","Everton","Second yellow given: challenge by Ramsey (NEW) on Armstrong (EVE)",'90:00+7:13'),
]

# Round 10 read from the PDF table (32 rows, 1 VAR overturn).
ROUNDS[10] = [
 R("Everton","Coventry City","No penalty: handball appeal against Tarkowski (EVE)",'37:54'),
 R("Everton","Coventry City","No penalty: challenge by Tarkowski (EVE) on Yirenkyi (COV)",'37:54'),
 R("Everton","Coventry City","No penalty: challenge by Mykolenko (EVE) on Awoniyi (COV)",'46:39'),
 R("Everton","Coventry City","Goal awarded: Sakamoto (COV) onside",'51:21'),
 R("Everton","Coventry City","No penalty: handball appeal against Armstrong (EVE)",'53:43'),
 R("Everton","Coventry City","Goal awarded: handball appeal against Barry (EVE)",'60:24'),
 R("Everton","Coventry City","Goal awarded: Dewsbury-Hall (EVE) onside",'80:21'),
 R("Everton","Coventry City","No red card: challenge by Branthwaite (EVE) on Yirenkyi (COV)",'87:40'),
 R("Leeds United","Tottenham Hotspur","No penalty: handball appeal against Fernandes (TOT)",'03:42'),
 R("Leeds United","Tottenham Hotspur","No red card: challenge by Bogle (LDS) on Tel (TOT)",'33:06'),
 R("Arsenal","Hull City","No penalty: challenge by Mendy (HUL) on Havertz (ARS)",'11:20'),
 R("Arsenal","Hull City","No penalty: Havertz (ARS) offside",'41:02'),
 R("Fulham","Newcastle United","Goal disallowed: challenge by Wissa (NEW) on Castagne (FUL)",'32:22'),
 R("Fulham","Newcastle United","No penalty: challenge by Burn (NEW) on Berge (FUL)",'73:31'),
 R("Brighton & Hove Albion","Brentford","No penalty: challenge by Ajer (BRE) on Ayari (BHA)",'03:27'),
 R("Brighton & Hove Albion","Brentford","No red card: challenge by Ajer (BRE) on De Cuyper (BHA)",'04:42'),
 R("Brighton & Hove Albion","Brentford","Red card: actions of Thiago (BRE) on Chema (BHA)",'20:30',True,"Red card given after review"),
 R("Brighton & Hove Albion","Brentford","Penalty awarded: challenge by Lewis-Potter (BRE) on Vuskovic (BHA)",'39:53'),
 R("Brighton & Hove Albion","Brentford","No penalty: challenge by Kayode (BRE) on Rutter (BHA)",'86:23'),
 R("Crystal Palace","Liverpool","No goal: Strand Larsen (CRY) offside",'32:21'),
 R("Crystal Palace","Liverpool","No red card: challenge by Mac Allister (LIV) on Wharton (CRY)",'60:34'),
 R("Crystal Palace","Liverpool","Penalty awarded: challenge by Kerkez (LIV) on Osorio (CRY)",'92:35'),
 R("Ipswich Town","Bournemouth","Penalty awarded: challenge by Cook (BOU) on Ouattara (IPS)",'71:01'),
 R("Ipswich Town","Bournemouth","No second yellow: actions of Tavernier (BOU)",'96:15'),
 R("Sunderland","Chelsea","No penalty: challenge by O'Nien (SUN) on Palmer (CHE)",'22:04'),
 R("Sunderland","Chelsea","Penalty awarded: challenge by Colwill (CHE) on Brobbey (SUN)",'32:47'),
 R("Sunderland","Chelsea","No red card: actions of Rogers (CHE) on Hume (SUN)",'48:17'),
 R("Sunderland","Chelsea","No penalty: handball appeal against Lavia (CHE)",'77:53'),
 R("Manchester United","Aston Villa","Penalty awarded: challenge by Kamara (AVL) on Cunha (MUN)",'12:48'),
 R("Manchester United","Aston Villa","No penalty: challenge by Fernandes (MUN) on Alysson (AVL)",'45:00+3:02'),
 R("Manchester United","Aston Villa","Penalty awarded: challenge by Dalot (MUN) on Alysson (AVL)",'46:25'),
 R("Manchester United","Aston Villa","Goal awarded: challenge by Lammens (MUN) on Suzuki (AVL)",'95:45'),
]

def kind(t):
    s = t.lower()
    if re.search(r'sending off|dogso|second caution', s): return 'card'
    if s.startswith('penalty') or s.startswith('no penalty'): return 'penalty'
    if s.startswith('goal'): return 'goal'
    return 'other'

for n, rows in ROUNDS.items():
    inc = [dict(home=h, away=a, kind=kind(t), text=t, time=tm, overturned=ov, note=note) for h,a,t,tm,ov,note in rows]
    name, url = SRC[n]
    obj = dict(round=n, source=dict(name=name, url=url), incidents=inc)
    with open(f'data/varlog/mw{n:02d}.js', 'w') as f:
        f.write('// Source: ' + name + '. Facts only; panel ratings are not stored.\n')
        f.write('VARLog.addRound(' + json.dumps(obj, ensure_ascii=False, indent=1) + ');\n')
    print(n, len(rows), 'rows,', sum(1 for r in rows if r[4]), 'overturns')
