# Formulário CEIA — Venda de Camisetas

Formulário público para venda de camisetas do CEIA + área administrativa para acompanhar e gerenciar os pedidos.

## Como rodar

```bash
npm install
npm start
```

O site sobe em `http://localhost:3000`.

- Formulário de compra: `http://localhost:3000/`
- Área do organizador: `http://localhost:3000/admin.html`

## Senha da área do organizador

A senha padrão é `ceia2026`. **Troque antes de usar de verdade**, definindo a variável de ambiente `ADMIN_PASSWORD` ao iniciar o servidor:

```bash
ADMIN_PASSWORD="sua-senha-aqui" npm start
```

## Onde ficam os dados

Os pedidos são salvos em `data/orders.json`. Faça backup desse arquivo periodicamente (ele não é enviado a nenhum lugar automaticamente).

## Regras já implementadas no formulário

- Preço: P, M, G, GG = R$ 55,00; Plus Size (EXG até 56) = R$ 70,00.
- Pagamento em dinheiro: aviso de que o pedido só é contabilizado após pagamento na secretaria da CEIA.
- Pagamento via Pix: aviso para enviar o comprovante ao WhatsApp (11) 99537-5284 — Marcos Alexandre.
- Cada pedido pode ter várias camisetas com cores e tamanhos diferentes.
- Status de cada pedido: pendente, pago ou cancelado — alterável na área do organizador.
