import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PrintService } from '../print/print.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { AddLineDto } from './dto/add-line.dto';
import { UpdateLineDto } from './dto/update-line.dto';
import { PayOrderDto } from './dto/pay-order.dto';
import { TransferTableDto } from './dto/transfer-table.dto';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);
  private readonly autoPrintOnPay: boolean;

  constructor(
    private readonly prisma: PrismaService,
    private readonly printService: PrintService,
  ) {
    this.autoPrintOnPay = process.env.AUTO_PRINT_ON_PAY === 'true';
  }

  /**
   * Génère un numéro de ticket unique au format YYYYMMDD-0001
   * Le compteur se réinitialise chaque jour
   */
  private async generateOrderNumber(): Promise<string> {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const datePrefix = `${year}${month}${day}`;

    // Trouver le dernier numéro du jour
    const lastOrder = await this.prisma.order.findFirst({
      where: {
        number: {
          startsWith: datePrefix,
        },
      },
      orderBy: {
        number: 'desc',
      },
    });

    let nextNumber = 1;
    if (lastOrder) {
      const lastNumberPart = lastOrder.number.split('-')[1];
      nextNumber = parseInt(lastNumberPart, 10) + 1;
    }

    return `${datePrefix}-${String(nextNumber).padStart(4, '0')}`;
  }

  /**
   * Recalcule le total d'une commande
   */
  private async recalculateTotal(orderId: number): Promise<number> {
    const lines = await this.prisma.orderLine.findMany({
      where: { orderId },
    });

    const subtotal = lines.reduce((sum, line) => sum + line.qty * line.price, 0);

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { discountTotal: true },
    });

    const total = subtotal - (order?.discountTotal || 0);

    await this.prisma.order.update({
      where: { id: orderId },
      data: { total },
    });

    return total;
  }

  /**
   * POST /api/orders
   * Crée une nouvelle draft ou retourne la draft existante pour une table
   */
  async create(createOrderDto: CreateOrderDto) {
    const { tableId, userId } = createOrderDto;

    // Si tableId fourni, vérifier s'il existe déjà une draft
    if (tableId) {
      const existingDraft = await this.prisma.order.findFirst({
        where: {
          tableId,
          status: 'draft',
        },
        include: {
          orderLines: {
            include: {
              product: true,
            },
          },
          table: true,
          user: true,
        },
      });

      if (existingDraft) {
        return existingDraft;
      }

      // Vérifier que la table existe
      const table = await this.prisma.table.findUnique({
        where: { id: tableId },
      });

      if (!table) {
        throw new NotFoundException(`Table with ID ${tableId} not found`);
      }
    }

    // Vérifier que l'utilisateur existe si fourni
    if (userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new NotFoundException(`User with ID ${userId} not found`);
      }
    }

    // Générer le numéro unique
    const number = await this.generateOrderNumber();

    // Créer la nouvelle draft
    const order = await this.prisma.order.create({
      data: {
        number,
        status: 'draft',
        total: 0,
        discountTotal: 0,
        tableId,
        userId: userId || 1, // Par défaut, on utilise l'admin (id=1)
      },
      include: {
        orderLines: {
          include: {
            product: true,
          },
        },
        table: true,
        user: true,
      },
    });

    return order;
  }

  /**
   * GET /api/orders/:id
   * Retourne une commande complète
   */
  async findOne(id: number) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        orderLines: {
          include: {
            product: true,
          },
        },
        table: true,
        user: true,
      },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  /**
   * GET /api/tables/:tableId/open-order
   * Retourne la draft d'une table ou null
   */
  async findOpenOrderByTable(tableId: number) {
    const order = await this.prisma.order.findFirst({
      where: {
        tableId,
        status: 'draft',
      },
      include: {
        orderLines: {
          include: {
            product: true,
          },
        },
        table: true,
        user: true,
      },
    });

    return order || null;
  }

  /**
   * POST /api/orders/:id/lines
   * Ajoute une ligne à la commande
   */
  async addLine(orderId: number, addLineDto: AddLineDto) {
    const { productId, qty, note } = addLineDto;

    // Vérifier que la commande existe et est en draft
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${orderId} not found`);
    }

    if (order.status !== 'draft') {
      throw new BadRequestException(
        'Cannot add line to a non-draft order. Status must be draft.',
      );
    }

    // Vérifier que le produit existe et récupérer son prix
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${productId} not found`);
    }

    // Ajouter la ligne avec le prix copié du produit
    await this.prisma.orderLine.create({
      data: {
        orderId,
        productId,
        qty,
        price: product.price,
        note,
      },
    });

    // Recalculer le total
    await this.recalculateTotal(orderId);

    // Retourner la commande complète
    return this.findOne(orderId);
  }

  /**
   * PATCH /api/orders/:id/lines/:lineId
   * Modifie une ligne existante
   */
  async updateLine(
    orderId: number,
    lineId: number,
    updateLineDto: UpdateLineDto,
  ) {
    // Vérifier que la commande existe et est en draft
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${orderId} not found`);
    }

    if (order.status !== 'draft') {
      throw new BadRequestException(
        'Cannot update line in a non-draft order. Status must be draft.',
      );
    }

    // Vérifier que la ligne existe et appartient bien à cette commande
    const line = await this.prisma.orderLine.findUnique({
      where: { id: lineId },
    });

    if (!line) {
      throw new NotFoundException(`Order line with ID ${lineId} not found`);
    }

    if (line.orderId !== orderId) {
      throw new BadRequestException(
        `Line ${lineId} does not belong to order ${orderId}`,
      );
    }

    // Mettre à jour la ligne
    await this.prisma.orderLine.update({
      where: { id: lineId },
      data: updateLineDto,
    });

    // Recalculer le total
    await this.recalculateTotal(orderId);

    // Retourner la commande complète
    return this.findOne(orderId);
  }

  /**
   * DELETE /api/orders/:id/lines/:lineId
   * Supprime une ligne
   */
  async removeLine(orderId: number, lineId: number) {
    // Vérifier que la commande existe et est en draft
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${orderId} not found`);
    }

    if (order.status !== 'draft') {
      throw new BadRequestException(
        'Cannot remove line from a non-draft order. Status must be draft.',
      );
    }

    // Vérifier que la ligne existe et appartient bien à cette commande
    const line = await this.prisma.orderLine.findUnique({
      where: { id: lineId },
    });

    if (!line) {
      throw new NotFoundException(`Order line with ID ${lineId} not found`);
    }

    if (line.orderId !== orderId) {
      throw new BadRequestException(
        `Line ${lineId} does not belong to order ${orderId}`,
      );
    }

    // Supprimer la ligne
    await this.prisma.orderLine.delete({
      where: { id: lineId },
    });

    // Recalculer le total
    await this.recalculateTotal(orderId);

    // Retourner la commande complète
    return this.findOne(orderId);
  }

  /**
   * POST /api/orders/:id/pay
   * Marque une commande comme payée
   */
  async pay(orderId: number, payOrderDto: PayOrderDto) {
    const { paymentMethod } = payOrderDto;

    // Vérifier que la commande existe et est en draft
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${orderId} not found`);
    }

    if (order.status !== 'draft') {
      throw new BadRequestException(
        'Cannot pay a non-draft order. Status must be draft.',
      );
    }

    // Mettre à jour le statut et le moyen de paiement
    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'paid',
        paymentMethod,
      },
      include: {
        orderLines: {
          include: {
            product: true,
          },
        },
        table: true,
        user: true,
      },
    });

    // Auto-print si configuré (best effort - ne bloque pas le paiement)
    if (this.autoPrintOnPay) {
      this.logger.log(
        `Auto-print activé pour order ${orderId}, tentative d'impression...`,
      );
      // Exécuter en arrière-plan sans bloquer la réponse
      this.printService
        .printTicketBestEffort(orderId)
        .then((result) => {
          if (result.success) {
            this.logger.log(result.message);
          } else {
            this.logger.warn(result.message);
          }
        })
        .catch((err) => {
          this.logger.error(
            `Erreur inattendue lors de l'auto-print: ${err.message}`,
          );
        });
    }

    return updatedOrder;
  }

  /**
   * POST /api/orders/:id/cancel
   * Annule une commande
   */
  async cancel(orderId: number) {
    // Vérifier que la commande existe et est en draft
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${orderId} not found`);
    }

    if (order.status !== 'draft') {
      throw new BadRequestException(
        'Cannot cancel a non-draft order. Status must be draft.',
      );
    }

    // Mettre à jour le statut
    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'cancelled',
      },
      include: {
        orderLines: {
          include: {
            product: true,
          },
        },
        table: true,
        user: true,
      },
    });

    return updatedOrder;
  }

  /**
   * POST /api/orders/:id/transfer-table
   * Transfère une commande vers une autre table
   */
  async transferTable(orderId: number, transferTableDto: TransferTableDto) {
    const { newTableId } = transferTableDto;

    // Vérifier que la commande existe et est en draft
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${orderId} not found`);
    }

    if (order.status !== 'draft') {
      throw new BadRequestException(
        'Cannot transfer a non-draft order. Status must be draft.',
      );
    }

    // Vérifier que la nouvelle table existe
    const newTable = await this.prisma.table.findUnique({
      where: { id: newTableId },
    });

    if (!newTable) {
      throw new NotFoundException(`Table with ID ${newTableId} not found`);
    }

    // Vérifier que la nouvelle table n'a pas déjà une draft
    const existingDraft = await this.prisma.order.findFirst({
      where: {
        tableId: newTableId,
        status: 'draft',
        id: { not: orderId }, // Exclure la commande actuelle
      },
    });

    if (existingDraft) {
      throw new BadRequestException(
        `Table ${newTableId} already has an open draft order (ID: ${existingDraft.id})`,
      );
    }

    // Transférer la commande
    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        tableId: newTableId,
      },
      include: {
        orderLines: {
          include: {
            product: true,
          },
        },
        table: true,
        user: true,
      },
    });

    return updatedOrder;
  }
}
