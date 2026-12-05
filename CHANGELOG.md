# Changelog

Mudanças relevantes do Lentes. O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e as versões seguem o [SemVer](https://semver.org/lang/pt-BR/).

## [1.3.1] - 2026-12-05

### Corrigido

- O app agora se atualiza sozinho: quando há versão nova, ele recarrega uma vez ao abrir e avisa "Atualizado para a versão X". Antes era preciso fechar e abrir duas vezes.
- O número da versão aparece no Diagnóstico.

## [1.3.0] - 2026-12-05

### Adicionado

- Leitura de QR code em tempo real: moldura em volta do código e cartão com o conteúdo, com botões para abrir link, copiar texto e copiar a senha do Wi-Fi.
- Botão QR no topo para ligar ou desligar a leitura. A escolha fica salva.
- A leitura roda em segundo plano (Web Worker), em cerca de 3 quadros por segundo e numa cópia reduzida da imagem, para não esquentar o aparelho. Ela pausa durante a gravação de vídeo.
- Por segurança, só links http e https viram botão de abrir.

### Corrigido

- As miniaturas da galeria apareciam achatadas no Safari. Agora são sempre quadradas.

## [1.2.0] - 2026-11-22

### Adicionado

- Seleção na galeria igual à do app Fotos: tocar e segurar seleciona, arrastar marca várias, e a rolagem automática acompanha quando o dedo chega na borda.
- Barra de seleção com Salvar e Apagar, e uma confirmação de apagar no estilo do iOS.
- Estrutura do projeto em módulos (`js/`, `css/`, `icons/`), testes unitários, testes de ponta a ponta com câmera simulada, ESLint, Prettier e CI no GitHub Actions.
- Modelos de issue para relatar problemas e modelos de iPhone testados.

### Alterado

- Apagar uma captura no visualizador agora usa a mesma confirmação do iOS.

## [1.1.0] - 2026-11-22

### Adicionado

- Galeria interna com salvamento automático de cada foto e vídeo, que funciona offline.
- Envio em lote para o app Fotos, com marcação do que já foi salvo.
- A câmera abre sozinha ao iniciar o app.

### Corrigido

- Minimizar o app não desliga mais a câmera, o que evitava um novo pedido de permissão a cada volta.

## [1.0.0] - 2026-11-22

### Adicionado

- Câmera por lente separada, com religamento automático após corte por temperatura.
- Detecção de imagem preta, diagnóstico das câmeras reconhecidas pelo iOS e atalhos de zoom digital.
- Foto em resolução máxima e gravação de vídeo em MP4 com som.
- Funcionamento offline como app de Tela de Início.
