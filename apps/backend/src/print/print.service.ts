import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import PDFDocument from 'pdfkit';
import * as fs from 'fs';
import * as path from 'path';
import { print as printPDF } from 'pdf-to-printer';

@Injectable()
export class PrintService {
  private readonly logger = new Logger(PrintService.name);
  private readonly cafeName: string;
  private readonly printerName: string;
  private readonly footerText: string;

  constructor(private readonly prisma: PrismaService) {
    this.cafeName = process.env.CAFE_NAME || 'Café POS';
    this.printerName = process.env.PRINTER_NAME || 'POS80(2)';
    this.footerText = process.env.FOOTER_TEXT || 'Merci de votre visite !';
  }

  /**
   * Génère un PDF de ticket et l'imprime
   */
  private async generateAndPrintPDF(
    content: {
      header: string;
      date: string;
      orderNumber: string;
      table?: string;
      lines: Array<{
        name: string;
        qty: number;
        unitPrice: number;
        total: number;
      }>;
      total: number;
      footer: string;
    },
    filename: string,
  ): Promise<void> {
    const tempDir = path.join(process.cwd(), 'temp');
    const pdfPath = path.join(tempDir, filename);

    // Créer le dossier temp s'il n'existe pas
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: [226.77, 841.89], // 80mm de large (format ticket thermique)
          margins: { top: 10, bottom: 10, left: 10, right: 10 },
        });

        const writeStream = fs.createWriteStream(pdfPath);

        doc.pipe(writeStream);

        // Header - Nom du café
        doc
          .fontSize(14)
          .font('Helvetica-Bold')
          .text(content.header, { align: 'center' });
        doc.moveDown(0.5);

        // Date et numéro de commande
        doc.fontSize(9).font('Helvetica');
        doc.text(`Date: ${content.date}`, { align: 'left' });
        doc.text(`N° Commande: ${content.orderNumber}`, { align: 'left' });

        if (content.table) {
          doc.text(`Table: ${content.table}`, { align: 'left' });
        }

        doc.moveDown(0.5);
        doc
          .moveTo(10, doc.y)
          .lineTo(216.77, doc.y)
          .stroke();
        doc.moveDown(0.3);

        // Lignes de commande
        doc.fontSize(8);
        content.lines.forEach((line) => {
          const lineText = `${line.name}`;
          const qtyPriceText = `${line.qty} x ${line.unitPrice.toFixed(2)}€`;
          const totalText = `${line.total.toFixed(2)}€`;

          doc.text(lineText);
          doc.text(`  ${qtyPriceText}`, 10, doc.y, {
            align: 'left',
            width: 150,
            continued: false,
          });
          doc.text(totalText, 150, doc.y - 12, { align: 'right', width: 56.77 });
        });

        doc.moveDown(0.3);
        doc
          .moveTo(10, doc.y)
          .lineTo(216.77, doc.y)
          .stroke();
        doc.moveDown(0.3);

        // Total
        doc.fontSize(11).font('Helvetica-Bold');
        const totalY = doc.y;
        doc.text('TOTAL:', 10, totalY, { align: 'left' });
        doc.text(`${content.total.toFixed(2)}€`, 150, totalY, {
          align: 'right',
          width: 56.77,
        });

        doc.moveDown(1);

        // Footer
        doc
          .fontSize(9)
          .font('Helvetica')
          .text(content.footer, { align: 'center' });

        doc.end();

        writeStream.on('finish', async () => {
          try {
            this.logger.log(
              `PDF généré: ${pdfPath}, envoi vers imprimante: ${this.printerName}`,
            );

            // Imprimer le PDF
            await printPDF(pdfPath, { printer: this.printerName });

            this.logger.log(`Impression réussie sur ${this.printerName}`);

            // Nettoyer le fichier temporaire
            setTimeout(() => {
              try {
                if (fs.existsSync(pdfPath)) {
                  fs.unlinkSync(pdfPath);
                  this.logger.log(`Fichier temporaire supprimé: ${pdfPath}`);
                }
              } catch (cleanupError) {
                this.logger.warn(
                  `Impossible de supprimer le fichier temporaire: ${pdfPath}`,
                );
              }
            }, 5000);

            resolve();
          } catch (printError) {
            this.logger.error(
              `Erreur lors de l'impression: ${printError.message}`,
            );
            reject(
              new InternalServerErrorException(
                `Impression échouée: ${printError.message}`,
              ),
            );
          }
        });

        writeStream.on('error', (error) => {
          this.logger.error(
            `Erreur lors de la création du PDF: ${error.message}`,
          );
          reject(
            new InternalServerErrorException(
              `Génération PDF échouée: ${error.message}`,
            ),
          );
        });
      } catch (error) {
        this.logger.error(`Erreur inattendue: ${error.message}`);
        reject(
          new InternalServerErrorException(
            `Erreur inattendue: ${error.message}`,
          ),
        );
      }
    });
  }

  /**
   * POST /api/print/test
   * Imprime un ticket de test
   */
  async printTest(): Promise<{ message: string }> {
    const now = new Date();
    const dateStr = now.toLocaleString('fr-FR');

    const content = {
      header: this.cafeName,
      date: dateStr,
      orderNumber: 'TEST-0001',
      table: 'Test Table',
      lines: [
        {
          name: 'Espresso',
          qty: 2,
          unitPrice: 2.5,
          total: 5.0,
        },
        {
          name: 'Croissant',
          qty: 1,
          unitPrice: 2.0,
          total: 2.0,
        },
      ],
      total: 7.0,
      footer: this.footerText,
    };

    await this.generateAndPrintPDF(content, `test-ticket-${Date.now()}.pdf`);

    return {
      message: `Ticket de test envoyé vers ${this.printerName}`,
    };
  }

  /**
   * POST /api/print/ticket/:orderId
   * Imprime le ticket d'une commande
   */
  async printTicket(orderId: number): Promise<{ message: string }> {
    // Récupérer la commande complète
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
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
      throw new NotFoundException(`Order with ID ${orderId} not found`);
    }

    if (!order.orderLines || order.orderLines.length === 0) {
      throw new BadRequestException(
        `Order ${orderId} has no lines to print`,
      );
    }

    const now = new Date(order.createdAt);
    const dateStr = now.toLocaleString('fr-FR');

    const content = {
      header: this.cafeName,
      date: dateStr,
      orderNumber: order.number,
      table: order.table ? order.table.name : undefined,
      lines: order.orderLines.map((line) => ({
        name: line.product.name,
        qty: line.qty,
        unitPrice: line.price,
        total: line.qty * line.price,
      })),
      total: order.total,
      footer: this.footerText,
    };

    await this.generateAndPrintPDF(
      content,
      `ticket-${order.number}-${Date.now()}.pdf`,
    );

    return {
      message: `Ticket ${order.number} envoyé vers ${this.printerName}`,
    };
  }

  /**
   * Tente d'imprimer un ticket (best effort, ne throw pas d'erreur)
   * Utilisé pour l'auto-print lors du paiement
   */
  async printTicketBestEffort(
    orderId: number,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const result = await this.printTicket(orderId);
      return { success: true, message: result.message };
    } catch (error) {
      this.logger.error(
        `Échec de l'impression automatique pour order ${orderId}: ${error.message}`,
      );
      return {
        success: false,
        message: `Impression automatique échouée: ${error.message}`,
      };
    }
  }
}
