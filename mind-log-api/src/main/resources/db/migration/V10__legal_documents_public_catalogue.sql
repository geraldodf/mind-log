-- Terms of Use and Privacy Policy, version 2026-12-25, in both languages.
-- A new wording is always a new migration (set is_current of the old version to FALSE, INSERT the new one),
-- never an UPDATE of the text: the acceptances already recorded point to these rows.
--
-- What changed from 2026-12-22: the names of the works are now a global, always public catalogue, so a
-- name someone creates is visible to everyone even when their own entry is private; a public entry also
-- shows the work's names in the other languages; and AI can be asked to fill in a work's data, which is
-- data of everyone who tracks it.
UPDATE legal_documents SET is_current = FALSE WHERE is_current;

INSERT INTO legal_documents (type, version, title_en, title_pt, content_en, content_pt, is_current)
VALUES (
    'TERMS_OF_USE',
    '2026-12-25',
    'MindLog Terms of Use',
    'Termos de Uso do MindLog',
    $legal$<h2>1. About these terms</h2>
<p>MindLog is a free app to keep track of what you watch, read and play. By creating an account, you agree to the rules below. If you do not agree, do not use the app.</p>

<h2>2. Your account</h2>
<p>You can create an account with name, username, email and password, or sign in with Google. The app is for people aged 18 or over. It is up to you to:</p>
<ul>
<li>provide true information and not impersonate anyone;</li>
<li>keep your password secret. <strong>We do not send password recovery emails yet:</strong> if you forget it, write to <strong>contato@daroz.dev</strong>;</li>
<li>let us know if you suspect someone has accessed your account.</li>
</ul>

<h2>3. Your content</h2>
<p>What you write remains yours. You allow us to store and show that content only so the app can work, according to the visibility you choose.</p>
<p><strong>A new entry starts as public.</strong> Other signed-in users can see it, and your profile is also shown to them. Check the visibility before saving.</p>
<p><strong>The names of the works are a shared, always public catalogue.</strong> An entry of yours points to a work of that catalogue instead of carrying a title of its own. When you type a name the catalogue does not have, the work is created there and <strong>its name becomes visible to everyone, in every language it has, even if your entry is private</strong>. What stays private is your entry: your rating, dates, notes and review.</p>
<p>The catalogue belongs to everyone who uses the app. Anyone can create a work or a collection; correcting data, translating a name, merging duplicates and organising collections is up to the app administration. A work is not deleted along with your account: the name stays in the catalogue, with no link to you.</p>

<h2>4. What is not allowed</h2>
<ul>
<li>using the app for anything illegal;</li>
<li>posting insults, threats, discrimination, harassment or other people's personal data;</li>
<li>posting content that violates other people's rights;</li>
<li>importing files that are not yours;</li>
<li>mass collecting user data, disrupting the app or bypassing security;</li>
<li>copying, reselling or redistributing the app.</li>
</ul>
<p>We may suspend or close accounts that break these rules. To report content, write to <strong>contato@daroz.dev</strong>.</p>

<h2>5. Artificial intelligence recommendations</h2>
<p>They are optional, have a daily limit and send part of your library, including private entries, to an AI company. The Privacy Policy explains what is sent. The AI can make mistakes, or suggest a title that does not exist or does not suit you. Check the age rating before watching, reading or playing.</p>
<p><strong>Filling in the data of a work with AI</strong> is another optional feature, also with a daily limit. It sends only the name of the work and its media type, never your library, and what comes back fills in what the work was missing: year, original language, next release date, official names and the seasons that already came out. <strong>That data belongs to the catalogue, so it changes for everyone who tracks the work.</strong> The AI can be wrong here too; the app administration corrects what is wrong.</p>

<h2>6. Other services</h2>
<p>Letterboxd, Goodreads, MyAnimeList and Google belong to other companies. MindLog is not affiliated with Letterboxd, Goodreads or MyAnimeList: it only reads the file you downloaded from them. Names and trademarks of titles belong to their owners.</p>

<h2>7. How the app runs</h2>
<p>The app is free and may have failures or be unavailable. We may change or end features and will give reasonable notice when the change is important. Keep your own copy of anything essential.</p>

<h2>8. Liability</h2>
<p>To the extent the law allows, we are not liable for what users post or for access caused by carelessness with the password.</p>
<p>Nothing in these terms removes rights that Brazilian law guarantees you, including those in the Consumer Protection Code.</p>

<h2>9. Closing your account</h2>
<p>You can delete your account on the profile screen. Deletion cannot be undone. The Privacy Policy explains what is deleted and what may remain.</p>

<h2>10. Changes to these terms</h2>
<p>Each version is dated. If a change is important, we will let you know in the app before it takes effect.</p>

<h2>11. Law, courts and language</h2>
<p>Brazilian law applies. Disputes can be taken to the courts of the city where you live. If there is any difference between languages, the Portuguese version prevails.</p>

<h2>12. Contact</h2>
<p><strong>contato@daroz.dev</strong></p>$legal$,
    $legal$<h2>1. Sobre estes termos</h2>
<p>O MindLog é um aplicativo gratuito para registrar o que você assiste, lê e joga. Ao criar uma conta, você concorda com as regras abaixo. Se não concordar, não use o app.</p>

<h2>2. Sua conta</h2>
<p>Você pode criar a conta com nome, nome de usuário, e-mail e senha, ou entrar com o Google. O app é para maiores de 18 anos. Cabe a você:</p>
<ul>
<li>informar dados verdadeiros e não se passar por outra pessoa;</li>
<li>manter a senha em segredo. <strong>Ainda não enviamos e-mail de recuperação de senha:</strong> se esquecê-la, escreva para <strong>contato@daroz.dev</strong>;</li>
<li>avisar se desconfiar que alguém entrou na sua conta.</li>
</ul>

<h2>3. Seu conteúdo</h2>
<p>O que você escreve continua sendo seu. Você nos autoriza a guardar e mostrar esse conteúdo só para o app funcionar, conforme a visibilidade que você escolher.</p>
<p><strong>Uma obra nova começa como pública.</strong> Outros usuários conectados podem vê-la, e seu perfil também aparece para eles. Confira a visibilidade antes de salvar.</p>
<p><strong>Os nomes das obras são um catálogo comum e sempre público.</strong> Uma entrada sua aponta para uma obra desse catálogo em vez de ter um título próprio. Quando você digita um nome que o catálogo não tem, a obra nasce lá e <strong>o nome dela passa a ser visível para todo mundo, em todos os idiomas que tiver, mesmo que sua entrada seja privada</strong>. O que continua privado é a sua entrada: sua nota, suas datas, suas anotações e seu review.</p>
<p>O catálogo é de todas as pessoas que usam o app. Qualquer uma pode criar uma obra ou uma coleção; corrigir dados, traduzir um nome, fundir duplicatas e organizar coleções é da administração do app. A obra não é apagada junto com a sua conta: o nome continua no catálogo, sem ligação com você.</p>

<h2>4. O que não é permitido</h2>
<ul>
<li>usar o app para algo ilegal;</li>
<li>publicar ofensas, ameaças, discriminação, assédio ou dados pessoais de outras pessoas;</li>
<li>publicar conteúdo que viole direitos de outras pessoas;</li>
<li>importar arquivos que não são seus;</li>
<li>coletar dados de usuários em massa, atrapalhar o app ou burlar a segurança;</li>
<li>copiar, revender ou redistribuir o app.</li>
</ul>
<p>Podemos suspender ou encerrar contas que descumpram estas regras. Para denunciar um conteúdo, escreva para <strong>contato@daroz.dev</strong>.</p>

<h2>5. Recomendações por inteligência artificial</h2>
<p>São opcionais, têm limite diário e enviam parte da sua biblioteca, inclusive obras privadas, a uma empresa de IA. A Política de Privacidade explica o quê. A IA pode errar, indicar uma obra que não existe ou que não combina com você. Confira a classificação indicativa antes de assistir, ler ou jogar.</p>
<p><strong>Preencher os dados de uma obra com IA</strong> é outra função opcional, também com limite diário. Ela envia só o nome da obra e o tipo de mídia, nunca a sua biblioteca, e o que volta preenche o que faltava na obra: ano, idioma original, data do próximo lançamento, nomes oficiais e as temporadas que já passaram. <strong>Esse dado é do catálogo, então muda para todo mundo que acompanha a obra.</strong> A IA também pode errar aqui; a administração do app corrige o que estiver errado.</p>

<h2>6. Outros serviços</h2>
<p>Letterboxd, Goodreads, MyAnimeList e Google são de outras empresas. O MindLog não é ligado a Letterboxd, Goodreads ou MyAnimeList: apenas lê o arquivo que você baixou de lá. Os nomes e marcas das obras pertencem a seus donos.</p>

<h2>7. Funcionamento do app</h2>
<p>O app é gratuito e pode ter falhas ou ficar fora do ar. Podemos mudar ou encerrar funções e avisaremos com antecedência razoável quando a mudança for importante. Guarde sua própria cópia do que for essencial.</p>

<h2>8. Responsabilidade</h2>
<p>Dentro do que a lei permite, não respondemos pelo que os usuários publicam nem por acessos causados por descuido com a senha.</p>
<p>Nada nestes termos retira direitos que a lei brasileira garante a você, inclusive os do Código de Defesa do Consumidor.</p>

<h2>9. Encerramento</h2>
<p>Você pode excluir sua conta na tela de perfil. A exclusão não pode ser desfeita. A Política de Privacidade explica o que é apagado e o que pode restar.</p>

<h2>10. Mudanças nestes termos</h2>
<p>Cada versão tem data. Se uma mudança for importante, avisaremos no app antes de ela valer.</p>

<h2>11. Lei, foro e idioma</h2>
<p>Valem as leis brasileiras. Conflitos podem ser levados à Justiça da cidade onde você mora. Se houver diferença entre os idiomas, vale a versão em português.</p>

<h2>12. Contato</h2>
<p><strong>contato@daroz.dev</strong></p>$legal$,
    TRUE
);

INSERT INTO legal_documents (type, version, title_en, title_pt, content_en, content_pt, is_current)
VALUES (
    'PRIVACY_POLICY',
    '2026-12-25',
    'MindLog Privacy Policy',
    'Política de Privacidade do MindLog',
    $legal$<h2>Summary</h2>
<ul>
<li>We store your account and your library so the app can work. We do not sell data or show ads.</li>
<li><strong>Your profile is visible to other signed-in users.</strong> A new entry starts as public, and you can switch it to private before saving.</li>
<li><strong>The names of the works are a shared, always public catalogue.</strong> Creating a work makes its name visible to everyone, even if your entry is private.</li>
<li>Artificial intelligence only receives something when you ask: recommendations, or filling in the data of a work.</li>
<li>You can delete your account on the profile screen.</li>
<li>Questions and requests: <strong>contato@daroz.dev</strong>.</li>
</ul>

<h2>1. Who is responsible for your data</h2>
<p>The data controller is whoever maintains MindLog. The channel for any privacy matter is <strong>contato@daroz.dev</strong>.</p>

<h2>2. What data we use</h2>
<p><strong>What you provide</strong></p>
<ul>
<li><strong>Sign-up:</strong> name, username, email and password. The password is stored in scrambled form (hash), and we cannot read it.</li>
<li><strong>Google sign-in, if you choose it:</strong> Google sends us your name, email, an account identifier and the address of your picture. We do not receive your Google password.</li>
<li><strong>Library:</strong> the work of the catalogue each entry points to, plus its type, status, rating, feelings, recommendation, dates, notes, review, favorites, top 10 and visibility, and the types and statuses you create.</li>
<li><strong>Catalogue:</strong> the name of a work or collection you create there, its names in other languages, year, original language, next release date and seasons. <strong>None of this is private data: it is the name of a published work, and it is public.</strong> We do record which account created it, which nobody else sees.</li>
<li><strong>Import files:</strong> we read your Letterboxd, Goodreads or MyAnimeList file to create your entries and do not keep it.</li>
<li><strong>Suggestions:</strong> the text you send us.</li>
</ul>
<p><strong>What comes from use</strong></p>
<ul>
<li>who you follow and who follows you;</li>
<li>the version and date on which you accepted these documents;</li>
<li>recommendations you received and what you did with them;</li>
<li>notifications and records of actions in the account;</li>
<li>password recovery requests, with your email;</li>
<li>technical server records, which may contain IP address, username and entry titles.</li>
</ul>

<h2>3. What other people see</h2>
<p>Any signed-in user can find your profile and see your name, username, picture, sign-up date, followers, who you follow and your <strong>public</strong> entries. There is currently no way to hide the whole profile.</p>
<p>Of each public entry, other users only see the <strong>name of the work, including its names in the other languages, and the type, status, rating, feelings and recommendation</strong>. Notes, review and dates are not shown. To keep something to yourself, mark the entry as private. Imported entries come in as private.</p>
<p><strong>The catalogue of works is public to every signed-in user, always.</strong> A name you type that the catalogue does not have creates a work there, and that name, in every language it has, is then visible to everyone and usable by everyone, even while your own entry stays private. Nobody can see from the catalogue who tracks a work, nor who created it.</p>
<p>When you follow someone, that person receives a notification with your name and username.</p>

<h2>4. Why we use it</h2>
<table>
<thead>
<tr><th>Purpose</th><th>Legal basis (LGPD, the Brazilian data protection law)</th></tr>
</thead>
<tbody>
<tr><td>Keeping your account, library, profile, notifications and follows</td><td>Performance of the contract with you</td></tr>
<tr><td>Generating recommendations, when you ask</td><td>Performance of the contract, at your request</td></tr>
<tr><td>Protecting the service, investigating failures and keeping backups</td><td>Legitimate interest</td></tr>
<tr><td>Understanding how the app is used and reading suggestions</td><td>Legitimate interest</td></tr>
</tbody>
</table>
<p>The app administration can see the list of users, with email, the most active ones, the suggestions and the records of actions.</p>

<h2>5. Artificial intelligence</h2>
<p>Recommendations are optional and use Claude, from the company <strong>Anthropic</strong>. Nothing is sent before you click.</p>
<ul>
<li><strong>What is sent:</strong> title, type, rating and recommendation of part of your entries; titles you already know or dismissed; the names of your media types; and the language. <strong>This includes private entries.</strong></li>
<li><strong>What is not sent:</strong> notes, reviews, feelings, name, username and email.</li>
</ul>
<p><strong>Filling in the data of a work</strong> uses the same company and is also optional, with its own daily limit. Nothing is sent before you click.</p>
<ul>
<li><strong>What is sent:</strong> the name of the work, its names in other languages and its media type. Nothing else of the catalogue, and <strong>nothing of your library</strong>.</li>
<li><strong>What is not sent:</strong> your entries, ratings, notes, reviews, feelings, name, username and email.</li>
</ul>
<p>What comes back fills in only what the work was missing, and that is catalogue data: it changes for everyone who tracks the work, not only for you.</p>
<p>According to Anthropic's terms, content sent through this kind of service is not used to train models and, as a rule, is deleted within 30 days. There are exceptions, such as a suspected breach of its usage rules or a legal obligation.</p>

<h2>6. Who data is shared with</h2>
<ul>
<li><strong>Other users:</strong> what is described in section 3.</li>
<li><strong>Hostinger:</strong> the server where the system and the data are kept.</li>
<li><strong>Cloudflare:</strong> protects the site, which its traffic passes through, and stores encrypted backups.</li>
<li><strong>Google:</strong> only for Google sign-in. If your picture comes from Google, the browser of anyone who sees it fetches the image from Google.</li>
<li><strong>Anthropic:</strong> only for recommendations.</li>
<li><strong>Authorities:</strong> when required by law or a court order.</li>
</ul>

<h2>7. Data outside Brazil</h2>
<p>Anthropic, Google and Cloudflare are companies from the United States and may process data there and in other countries where they operate. This happens for the time and purposes described in this policy: recommendations when you ask, sign-in when you choose Google, and protection and backups of the service. To learn more about these transfers, write to <strong>contato@daroz.dev</strong>.</p>

<h2>8. Cookies and browser storage</h2>
<p>We do not use advertising cookies or visit analytics tools.</p>
<ul>
<li><strong>Google sign-in cookie:</strong> lasts 3 minutes and is only used to complete the sign-in safely.</li>
<li><strong>In your browser:</strong> the codes that keep you signed in, the theme, the language and whether you have already seen the welcome guide.</li>
</ul>

<h2>9. How long we keep it</h2>
<ul>
<li><strong>Active account:</strong> for as long as it exists.</li>
<li><strong>Deleted account:</strong> we delete from the system your sign-up data, library, recommendations, notifications received and the list of who you follow and who follows you.</li>
<li><strong>What may remain:</strong> the works and collections you created in the catalogue, which stay there with no link to you, because they are names of published works that other people use; the text of suggestions you sent and the records of actions, with no link to the account; notifications already delivered to other people with your name; password recovery requests with your email; and technical records, which are replaced as new records come in. Want us to delete what remains too? Write to us.</li>
<li><strong>Backups:</strong> automatic ones are deleted in about 30 days. Manual copies are replaced by newer ones, with no fixed number of days.</li>
</ul>

<h2>10. Security</h2>
<p>The password is stored as a hash, the connection is encrypted and private entries are not shown to other users.</p>
<p>No system is completely secure. If there is an incident with relevant risk or harm to you, we will notify you and the Brazilian data protection authority (ANPD).</p>

<h2>11. Your rights</h2>
<p>You can, free of charge:</p>
<ul>
<li>find out whether we process your data and receive a copy;</li>
<li>correct data;</li>
<li>request the anonymization, blocking or deletion of what is unnecessary or unlawful;</li>
<li>request portability;</li>
<li>find out who the data was shared with;</li>
<li>object to a use you consider unlawful;</li>
<li>withdraw a consent, and find out what happens if you do not give it, where consent is requested.</li>
</ul>
<p><strong>In the app itself</strong> you can edit your profile and entries, change visibility and delete your account. <strong>For anything else,</strong> including a copy of your data, write to <strong>contato@daroz.dev</strong>. We reply within 15 days and may ask you to confirm that the account is yours.</p>
<p>You can also complain to the ANPD (gov.br/anpd) and to consumer protection bodies.</p>

<h2>12. Minors</h2>
<p>MindLog is for people aged 18 or over. If we learn that an account belongs to a minor, it may be closed.</p>

<h2>13. Changes to this policy</h2>
<p>Each version is dated. If a change is important, we will let you know in the app. If there is any difference between languages, the Portuguese version prevails.</p>$legal$,
    $legal$<h2>Resumo</h2>
<ul>
<li>Guardamos sua conta e sua biblioteca para o app funcionar. Não vendemos dados nem mostramos publicidade.</li>
<li><strong>Seu perfil é visível para outros usuários conectados.</strong> Uma obra nova começa como pública, e você pode mudar para privada antes de salvar.</li>
<li><strong>Os nomes das obras são um catálogo comum e sempre público.</strong> Criar uma obra torna o nome dela visível para todo mundo, mesmo que sua entrada seja privada.</li>
<li>A inteligência artificial só recebe algo quando você pede: recomendações ou o preenchimento dos dados de uma obra.</li>
<li>Você pode excluir sua conta na tela de perfil.</li>
<li>Dúvidas e pedidos: <strong>contato@daroz.dev</strong>.</li>
</ul>

<h2>1. Quem cuida dos seus dados</h2>
<p>O controlador dos dados é o responsável pelo MindLog. O canal para qualquer assunto de privacidade é <strong>contato@daroz.dev</strong>.</p>

<h2>2. Quais dados usamos</h2>
<p><strong>Que você informa</strong></p>
<ul>
<li><strong>Cadastro:</strong> nome, nome de usuário, e-mail e senha. A senha é guardada de forma embaralhada (hash), e não conseguimos lê-la.</li>
<li><strong>Login com Google, se você escolher:</strong> o Google nos envia seu nome, e-mail, um identificador da conta e o endereço da sua foto. Não recebemos sua senha do Google.</li>
<li><strong>Biblioteca:</strong> a obra do catálogo para que cada entrada aponta, mais o tipo, status, nota, sentimentos, indicação, datas, anotações, review, favoritos, top 10 e visibilidade dela, e os tipos e status que você criar.</li>
<li><strong>Catálogo:</strong> o nome de uma obra ou coleção que você criar lá, os nomes dela em outros idiomas, ano, idioma original, data do próximo lançamento e temporadas. <strong>Nada disso é dado privado: é o nome de uma obra publicada, e é público.</strong> Guardamos qual conta criou, o que ninguém mais vê.</li>
<li><strong>Arquivos de importação:</strong> lemos o arquivo do Letterboxd, Goodreads ou MyAnimeList para criar suas obras e não o guardamos.</li>
<li><strong>Sugestões:</strong> o texto que você nos manda.</li>
</ul>
<p><strong>Que surgem com o uso</strong></p>
<ul>
<li>quem você segue e quem segue você;</li>
<li>a versão e a data em que você aceitou estes documentos;</li>
<li>recomendações recebidas e o que você fez com elas;</li>
<li>avisos e registros de ações na conta;</li>
<li>pedidos de recuperação de senha, com seu e-mail;</li>
<li>registros técnicos do servidor, que podem conter endereço IP, nome de usuário e títulos de obras.</li>
</ul>

<h2>3. O que outras pessoas veem</h2>
<p>Qualquer usuário conectado pode encontrar seu perfil e ver nome, nome de usuário, foto, data de cadastro, seguidores, quem você segue e suas obras <strong>públicas</strong>. Hoje não há como esconder o perfil inteiro.</p>
<p>De cada obra pública, os outros usuários veem só <strong>o nome da obra, inclusive os nomes dela nos outros idiomas, e o tipo, status, nota, sentimentos e indicação</strong>. Anotações, review e datas não são mostrados. Para guardar algo só para você, marque a obra como privada. Obras importadas entram como privadas.</p>
<p><strong>O catálogo de obras é público para todo usuário conectado, sempre.</strong> Um nome que você digita e que o catálogo não tem cria uma obra lá, e esse nome, em todos os idiomas que tiver, passa a ser visível para todo mundo e usável por todo mundo, mesmo com a sua entrada continuando privada. Pelo catálogo ninguém vê quem acompanha uma obra, nem quem a criou.</p>
<p>Quando você segue alguém, a pessoa recebe um aviso com seu nome e nome de usuário.</p>

<h2>4. Para que usamos</h2>
<table>
<thead>
<tr><th>Finalidade</th><th>Base legal (LGPD)</th></tr>
</thead>
<tbody>
<tr><td>Manter sua conta, sua biblioteca, seu perfil, os avisos e quem você segue</td><td>Execução do contrato com você</td></tr>
<tr><td>Gerar recomendações, quando você pede</td><td>Execução do contrato, a seu pedido</td></tr>
<tr><td>Proteger o serviço, investigar falhas e manter cópias de segurança</td><td>Legítimo interesse</td></tr>
<tr><td>Entender o uso do app e ler sugestões</td><td>Legítimo interesse</td></tr>
</tbody>
</table>
<p>A administração do app vê a lista de usuários, com e-mail, os mais ativos, as sugestões e os registros de ações.</p>

<h2>5. Inteligência artificial</h2>
<p>As recomendações são opcionais e usam o Claude, da empresa <strong>Anthropic</strong>. Nada é enviado antes de você clicar.</p>
<ul>
<li><strong>O que é enviado:</strong> título, tipo, nota e indicação de parte das suas obras; títulos que você já conhece ou dispensou; nomes dos seus tipos de mídia; e o idioma. <strong>Isso inclui obras privadas.</strong></li>
<li><strong>O que não é enviado:</strong> anotações, reviews, sentimentos, nome, nome de usuário e e-mail.</li>
</ul>
<p><strong>Preencher os dados de uma obra</strong> usa a mesma empresa e também é opcional, com limite diário próprio. Nada é enviado antes de você clicar.</p>
<ul>
<li><strong>O que é enviado:</strong> o nome da obra, os nomes dela em outros idiomas e o tipo de mídia. Nada mais do catálogo, e <strong>nada da sua biblioteca</strong>.</li>
<li><strong>O que não é enviado:</strong> suas entradas, notas, anotações, reviews, sentimentos, nome, nome de usuário e e-mail.</li>
</ul>
<p>O que volta preenche só o que faltava na obra, e isso é dado do catálogo: muda para todo mundo que acompanha a obra, não só para você.</p>
<p>Segundo os termos da Anthropic, o conteúdo enviado por este tipo de serviço não é usado para treinar modelos e, em regra, é apagado em até 30 dias. Há exceções, como suspeita de violação das regras de uso ou obrigação legal.</p>

<h2>6. Com quem os dados são compartilhados</h2>
<ul>
<li><strong>Outros usuários:</strong> o que está na seção 3.</li>
<li><strong>Hostinger:</strong> servidor onde ficam o sistema e os dados.</li>
<li><strong>Cloudflare:</strong> protege o site, por onde passa o tráfego, e guarda cópias de segurança criptografadas.</li>
<li><strong>Google:</strong> só no login com Google. Se sua foto vier do Google, o navegador de quem a vê busca a imagem no Google.</li>
<li><strong>Anthropic:</strong> só nas recomendações.</li>
<li><strong>Autoridades:</strong> quando a lei ou uma ordem judicial obrigar.</li>
</ul>

<h2>7. Dados fora do Brasil</h2>
<p>Anthropic, Google e Cloudflare são empresas dos Estados Unidos e podem tratar dados lá e em outros países onde operam. Isso acontece pelo tempo e para os fins descritos nesta política: recomendações quando você pede, login quando você escolhe o Google, e proteção e cópias de segurança do serviço. Para saber mais sobre essas transferências, escreva para <strong>contato@daroz.dev</strong>.</p>

<h2>8. Cookies e armazenamento no navegador</h2>
<p>Não usamos cookies de publicidade nem ferramentas de análise de visitas.</p>
<ul>
<li><strong>Cookie do login com Google:</strong> dura 3 minutos e serve só para concluir o login com segurança.</li>
<li><strong>No seu navegador:</strong> os códigos que mantêm você conectado, o tema, o idioma e se você já viu as boas-vindas.</li>
</ul>

<h2>9. Por quanto tempo guardamos</h2>
<ul>
<li><strong>Conta ativa:</strong> enquanto ela existir.</li>
<li><strong>Conta excluída:</strong> apagamos do sistema seu cadastro, biblioteca, recomendações, avisos recebidos e a lista de quem você segue e de quem segue você.</li>
<li><strong>O que pode restar:</strong> as obras e coleções que você criou no catálogo, que continuam lá sem ligação com você, porque são nomes de obras publicadas que outras pessoas usam; o texto das sugestões que você enviou e os registros de ações, sem ligação com a conta; avisos já entregues a outras pessoas com seu nome; pedidos de recuperação de senha com seu e-mail; e registros técnicos, que são substituídos conforme novos registros chegam. Quer apagar também o que restar? Escreva para nós.</li>
<li><strong>Cópias de segurança:</strong> as automáticas são apagadas em cerca de 30 dias. Cópias manuais são substituídas por outras mais novas, sem prazo fixo em dias.</li>
</ul>

<h2>10. Segurança</h2>
<p>A senha é guardada como hash, a conexão é criptografada e obras privadas não aparecem para outros usuários.</p>
<p>Nenhum sistema é totalmente seguro. Se houver um incidente com risco ou dano relevante para você, avisaremos você e a Autoridade Nacional de Proteção de Dados (ANPD).</p>

<h2>11. Seus direitos</h2>
<p>Você pode, sem custo:</p>
<ul>
<li>saber se tratamos seus dados e receber uma cópia;</li>
<li>corrigir dados;</li>
<li>pedir a anonimização, o bloqueio ou a eliminação do que for desnecessário ou irregular;</li>
<li>pedir a portabilidade;</li>
<li>saber com quem os dados foram compartilhados;</li>
<li>se opor a um uso que você considere irregular;</li>
<li>retirar um consentimento e saber o que acontece se não o der, nos casos em que ele for pedido.</li>
</ul>
<p><strong>No próprio app</strong> você edita o perfil e as obras, muda a visibilidade e exclui a conta. <strong>Para o resto,</strong> inclusive uma cópia dos dados, escreva para <strong>contato@daroz.dev</strong>. Respondemos em até 15 dias e podemos pedir uma confirmação de que a conta é sua.</p>
<p>Você também pode reclamar à ANPD (gov.br/anpd) e aos órgãos de defesa do consumidor.</p>

<h2>12. Menores de idade</h2>
<p>O MindLog é para maiores de 18 anos. Se soubermos que uma conta é de menor, ela poderá ser encerrada.</p>

<h2>13. Mudanças nesta política</h2>
<p>Cada versão tem data. Se uma mudança for importante, avisaremos no app. Se houver diferença entre os idiomas, vale a versão em português.</p>$legal$,
    TRUE
);
