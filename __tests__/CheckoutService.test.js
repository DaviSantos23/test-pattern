import { CheckoutService } from '../src/services/CheckoutService.js';
import { CarrinhoBuilder } from './builders/CarrinhoBuilder.js';
import { UserMother } from './builders/UserMother.js';
import { Item } from '../src/domain/Item.js';

describe('CheckoutService', () => {
    
    describe('quando o pagamento falha', () => {
        it('deve retornar null', async () => {
            const carrinho = new CarrinhoBuilder().build();
            const cartaoCredito = '1234-5678-9012-3456';

            const gatewayStub = {
                cobrar: jest.fn().mockResolvedValue({ success: false })
            };
            const pedidoRepositoryDummy = {};
            const emailServiceDummy = {};

            const checkoutService = new CheckoutService(
                gatewayStub,
                pedidoRepositoryDummy,
                emailServiceDummy
            );

            const pedido = await checkoutService.processarPedido(carrinho, cartaoCredito);

            expect(pedido).toBeNull();
        });
    });

    describe('quando um cliente Premium finaliza a compra', () => {
        it('deve aplicar 10% de desconto, cobrar o valor correto e enviar email', async () => {
            const usuarioPremium = UserMother.umUsuarioPremium();
            const carrinho = new CarrinhoBuilder()
                .comUser(usuarioPremium)
                .comItens([
                    new Item('Produto A', 150.0),
                    new Item('Produto B', 50.0)
                ])
                .build();
            const cartaoCredito = '1234-5678-9012-3456';

            const gatewayStub = {
                cobrar: jest.fn().mockResolvedValue({ success: true })
            };
            const pedidoRepositoryStub = {
                salvar: jest.fn().mockResolvedValue({ id: '123' })
            };
            const emailMock = {
                enviarEmail: jest.fn().mockResolvedValue()
            };

            const checkoutService = new CheckoutService(
                gatewayStub,
                pedidoRepositoryStub,
                emailMock
            );

            await checkoutService.processarPedido(carrinho, cartaoCredito);

            expect(gatewayStub.cobrar).toHaveBeenCalledWith(180, cartaoCredito);
            expect(emailMock.enviarEmail).toHaveBeenCalledTimes(1);
            expect(emailMock.enviarEmail).toHaveBeenCalledWith(
                usuarioPremium.email,
                'Seu Pedido foi Aprovado!',
                'Pedido 123 no valor de R$180'
            );
        });
    });
});