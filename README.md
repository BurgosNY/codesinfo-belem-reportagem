# Reportagem · Codesinfo Belém

Três protótipos de reportagem interativa da oficina. Protótipo do Codesinfo Belém, realizado na Ilha do Combú em 10 de dezembro de 2026.

- [Onde o fogo aparece](https://codesinfo-belem-reportagem.burgos.chatgpt.site/): focos do INPE na Amazônia Legal com filtros por território. A [nota metodológica](https://codesinfo-belem-reportagem.burgos.chatgpt.site/metodo/) documenta as fontes e o cruzamento.
- [Depois que o fogo aparece no mapa](https://codesinfo-belem-reportagem.burgos.chatgpt.site/marajo/): mapa narrativo do Marajó, com camadas de focos e cadastro rural, além de uma seção de monitoramento cidadão. A planilha original não faz parte do repositório; só a versão agregada publicada.
- [A nuvem tem endereço](https://codesinfo-belem-reportagem.burgos.chatgpt.site/nuvem/): especial em apuração sobre moradia e o projeto de data center no Miramar, em Belém, com mapa e linha do tempo.

Ao servir localmente, acesse `/`, `/marajo/` e `/nuvem/`. A coincidência espacial de um foco com um cadastro não indica autoria ou irregularidade.

## Rodar localmente

Na raiz do repositório, execute:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Abra <http://127.0.0.1:8000>. Não é necessário configurar chaves de API. A pasta `dist/` contém o HTML, CSS e JavaScript editáveis da demo.

## Origem

Versão de referência da demo da oficina: `90d9d30a45a15d0abf336ce59ae0453580e22ca4`. O export não inclui credenciais, configurações da hospedagem ou arquivos privados. As fontes, marcas e materiais de terceiros mantêm seus respectivos créditos e condições de uso.
