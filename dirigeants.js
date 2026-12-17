/* ================================================================
   dirigeants.js : la liste choisie (mode « Liste choisie »)
   ================================================================
   Une ligne = un dirigeant :
     nom | pays | fonction | période | année de début | c (chef) ou p (pape) | (recherche photo)

   Le 7e champ est facultatif : le texte à chercher sur Wikipédia, ou,
   avec un « = » devant, le titre exact de la page.
   ex. « François pape Jorge Bergoglio » ou « =Élisabeth Ire (reine d'Angleterre) »
   ================================================================ */

window.DIRIGEANTS = `
Khéops|Égypte|Pharaon|vers 2589–2566 av. J.-C.|-2589|c
Hammourabi|Babylone|Roi de Babylone|vers 1792–1750 av. J.-C.|-1792|c
Ramsès II|Égypte|Pharaon|vers 1279–1213 av. J.-C.|-1279|c
Cyrus II le Grand|Perse|Roi de Perse|559–530 av. J.-C.|-559|c
Périclès|Athènes|Stratège d'Athènes|vers 443–429 av. J.-C.|-443|c
Alexandre le Grand|Macédoine|Roi de Macédoine|336–323 av. J.-C.|-336|c
Ashoka|Inde|Empereur maurya|vers 268–232 av. J.-C.|-268|c
Qin Shi Huang|Chine|Premier empereur de Chine|221–210 av. J.-C.|-221|c
Vercingétorix|Gaule|Chef gaulois|siège d'Alésia, 52 av. J.-C.|-52|c
Cléopâtre VII|Égypte|Reine d'Égypte|51–30 av. J.-C.|-51|c
Jules César|Rome|Dictateur romain|49–44 av. J.-C.|-49|c
Auguste|Rome|Empereur romain|27 av. J.-C.–14|-27|c|=Auguste
Néron|Rome|Empereur romain|54–68|54|c
Marc Aurèle|Rome|Empereur romain|161–180|161|c
Constantin Ier|Rome|Empereur romain|306–337|306|c
Attila|Huns|Roi des Huns|434–453|434|c
Léon Ier le Grand|Rome|Pape|440–461|440|p|=Léon Ier (pape)
Justinien Ier|Byzance|Empereur byzantin|527–565|527|c
Grégoire Ier|Rome|Pape|590–604|590|p|=Grégoire Ier (pape)
Haroun al-Rachid|Califat abbasside|Calife|786–809|786|c
Charlemagne|Francs|Roi des Francs, empereur|768–814|768|c
Léon III|Rome|Pape|795–816|795|p|=Léon III (pape)
Alfred le Grand|Wessex|Roi du Wessex|871–899|871|c
Otton Ier|Saint-Empire|Empereur romain germanique|962–973|962|c
Hugues Capet|France|Roi des Francs|987–996|987|c
Guillaume le Conquérant|Angleterre|Roi d'Angleterre|1066–1087|1066|c
Grégoire VII|Rome|Pape|1073–1085|1073|p
Urbain II|Rome|Pape|1088–1099|1088|p
Frédéric Barberousse|Saint-Empire|Empereur|1155–1190|1155|c
Saladin|Égypte et Syrie|Sultan|1174–1193|1174|c
Richard Cœur de Lion|Angleterre|Roi d'Angleterre|1189–1199|1189|c
Innocent III|Rome|Pape|1198–1216|1198|p
Gengis Khan|Mongolie|Empereur mongol|1206–1227|1206|c
Saint Louis|France|Roi de France|1226–1270|1226|c|Louis IX roi de France Saint Louis
Kubilai Khan|Empire mongol|Grand khan|1260–1294|1260|c
Philippe le Bel|France|Roi de France|1285–1314|1285|c
Boniface VIII|Rome|Pape|1294–1303|1294|p
Clément V|Avignon|Pape|1305–1314|1305|p|=Clément V
Mansa Moussa|Mali|Empereur du Mali|vers 1312–1337|1312|c
Tamerlan|Asie centrale|Émir|1370–1405|1370|c
Mehmed II|Empire ottoman|Sultan|1451–1481|1451|c
Ivan III|Russie|Grand-prince de Moscou|1462–1505|1462|c
Isabelle Ire|Castille|Reine de Castille|1474–1504|1474|c|=Isabelle la Catholique
Alexandre VI|Rome|Pape|1492–1503|1492|p
Jules II|Rome|Pape|1503–1513|1503|p
Henri VIII|Angleterre|Roi d'Angleterre|1509–1547|1509|c
Léon X|Rome|Pape|1513–1521|1513|p
François Ier|France|Roi de France|1515–1547|1515|c
Charles Quint|Saint-Empire|Empereur|1519–1556|1519|c
Soliman le Magnifique|Empire ottoman|Sultan|1520–1566|1520|c
Akbar|Empire moghol|Empereur moghol|1556–1605|1556|c|=Akbar
Élisabeth Ire|Angleterre|Reine d'Angleterre|1558–1603|1558|c|=Élisabeth Ire (reine d'Angleterre)
Henri IV|France|Roi de France|1589–1610|1589|c
Tokugawa Ieyasu|Japon|Shogun|1603–1605|1603|c
Louis XIV|France|Roi de France|1643–1715|1643|c
Oliver Cromwell|Angleterre|Lord Protecteur|1653–1658|1653|c
Pierre le Grand|Russie|Tsar|1682–1725|1682|c
Frédéric II|Prusse|Roi de Prusse|1740–1786|1740|c
Marie-Thérèse|Autriche|Archiduchesse d'Autriche|1740–1780|1740|c
Catherine II|Russie|Impératrice de Russie|1762–1796|1762|c
Louis XVI|France|Roi de France|1774–1792|1774|c
George Washington|États-Unis|Président|1789–1797|1789|c
Toussaint Louverture|Saint-Domingue|Chef de la colonie|vers 1797–1802|1797|c
Pie VII|Rome|Pape|1800–1823|1800|p
Napoléon Ier|France|Empereur des Français|1804–1814|1804|c
Simón Bolívar|Grande Colombie|Président|1819–1830|1819|c
Victoria|Royaume-Uni|Reine|1837–1901|1837|c|=Victoria (reine du Royaume-Uni)
Pie IX|Rome|Pape|1846–1878|1846|p
Napoléon III|France|Président puis empereur|1848–1870|1848|c
Abraham Lincoln|États-Unis|Président|1861–1865|1861|c
Meiji|Japon|Empereur du Japon|1867–1912|1867|c|=Mutsuhito
Adolphe Thiers|France|Chef de l'État|1871–1873|1871|c
Otto von Bismarck|Allemagne|Chancelier|1871–1890|1871|c
Léon XIII|Rome|Pape|1878–1903|1878|p
Nicolas II|Russie|Tsar|1894–1917|1894|c
Georges Clemenceau|France|Président du Conseil|1906–1909 et 1917–1920|1906|c
Lénine|Russie soviétique|Chef du gouvernement|1917–1924|1917|c
Benito Mussolini|Italie|Chef du gouvernement|1922–1943|1922|c
Mustafa Kemal Atatürk|Turquie|Président|1923–1938|1923|c
Joseph Staline|URSS|Dirigeant de l'URSS|1924–1953|1924|c
Haïlé Sélassié Ier|Éthiopie|Empereur d'Éthiopie|1930–1974|1930|c
António de Oliveira Salazar|Portugal|Président du Conseil|1932–1968|1932|c
Franklin D. Roosevelt|États-Unis|Président|1933–1945|1933|c
Adolf Hitler|Allemagne|Chancelier|1933–1945|1933|c
Francisco Franco|Espagne|Chef de l'État|1939–1975|1939|c
Pie XII|Rome|Pape|1939–1958|1939|p
Winston Churchill|Royaume-Uni|Premier ministre|1940–1945 et 1951–1955|1940|c
Hô Chi Minh|Viêt Nam|Président|1945–1969|1945|c
Tito|Yougoslavie|Dirigeant de la Yougoslavie|1945–1980|1945|c|=Josip Broz Tito
Jawaharlal Nehru|Inde|Premier ministre|1947–1964|1947|c
David Ben Gourion|Israël|Premier ministre|1948–1954 et 1955–1963|1948|c
Kim Il-sung|Corée du Nord|Dirigeant|1948–1994|1948|c
Konrad Adenauer|Allemagne de l'Ouest|Chancelier|1949–1963|1949|c
Mao Zedong|Chine|Dirigeant de la Chine|1949–1976|1949|c
Gamal Abdel Nasser|Égypte|Président|1956–1970|1956|c
Kwame Nkrumah|Ghana|Dirigeant du Ghana|1957–1966|1957|c
Jean XXIII|Rome|Pape|1958–1963|1958|p
Fidel Castro|Cuba|Dirigeant de Cuba|1959–2008|1959|c
Lee Kuan Yew|Singapour|Premier ministre|1959–1990|1959|c
Charles de Gaulle|France|Président|1959–1969|1959|c
John F. Kennedy|États-Unis|Président|1961–1963|1961|c
Paul VI|Rome|Pape|1963–1978|1963|p
Indira Gandhi|Inde|Première ministre|1966–1977 et 1980–1984|1966|c
Willy Brandt|Allemagne de l'Ouest|Chancelier|1969–1974|1969|c
Golda Meir|Israël|Première ministre|1969–1974|1969|c
Anouar el-Sadate|Égypte|Président|1970–1981|1970|c
Jean-Paul Ier|Rome|Pape|1978 (33 jours)|1978|p
Jean-Paul II|Rome|Pape|1978–2005|1978|p
Deng Xiaoping|Chine|Dirigeant de la Chine|1978–1989|1978|c
Margaret Thatcher|Royaume-Uni|Première ministre|1979–1990|1979|c
François Mitterrand|France|Président|1981–1995|1981|c
Ronald Reagan|États-Unis|Président|1981–1989|1981|c
Helmut Kohl|Allemagne|Chancelier|1982–1998|1982|c
Thomas Sankara|Burkina Faso|Président|1983–1987|1983|c
Mikhaïl Gorbatchev|URSS|Dirigeant de l'URSS|1985–1991|1985|c
Václav Havel|Tchécoslovaquie, Tchéquie|Président|1989–2003|1989|c
Boris Eltsine|Russie|Président|1991–1999|1991|c
Nelson Mandela|Afrique du Sud|Président|1994–1999|1994|c
Jacques Chirac|France|Président|1995–2007|1995|c
Tony Blair|Royaume-Uni|Premier ministre|1997–2007|1997|c
Vladimir Poutine|Russie|Président|2000–2008 et depuis 2012|2000|c
Lula|Brésil|Président|2003–2010 et depuis 2023|2003|c|=Luiz Inácio Lula da Silva
Angela Merkel|Allemagne|Chancelière|2005–2021|2005|c
Benoît XVI|Rome|Pape|2005–2013|2005|p
Shinzo Abe|Japon|Premier ministre|2006–2007 et 2012–2020|2006|c
Nicolas Sarkozy|France|Président|2007–2012|2007|c
Barack Obama|États-Unis|Président|2009–2017|2009|c
François Hollande|France|Président|2012–2017|2012|c
François (Jorge Bergoglio)|Rome|Pape|2013–2025|2013|p|François pape Jorge Bergoglio
Xi Jinping|Chine|Président|depuis 2013|2013|c
Narendra Modi|Inde|Premier ministre|depuis 2014|2014|c
Justin Trudeau|Canada|Premier ministre|2015–2025|2015|c
Donald Trump|États-Unis|Président|2017–2021 et depuis 2025|2017|c
Jacinda Ardern|Nouvelle-Zélande|Première ministre|2017–2023|2017|c
Volodymyr Zelensky|Ukraine|Président|depuis 2019|2019|c
Joe Biden|États-Unis|Président|2021–2025|2021|c
Léon XIV|Rome|Pape|depuis 2025|2025|p
`;
