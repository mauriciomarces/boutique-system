CREATE TABLE `garantias_pago` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `venta_id` BIGINT NOT NULL,
    `tipo` VARCHAR(30) NOT NULL,
    `identificador` VARCHAR(120) NULL,
    `descripcion` VARCHAR(500) NULL,
    `observaciones` TEXT NULL,
    `fecha_compromiso` DATETIME(0) NULL,
    `estado` VARCHAR(30) NOT NULL DEFAULT 'REGISTRADA',
    `registrada_por_id` BIGINT NULL,
    `creada_en` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `actualizada_en` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `uq_garantias_pago_venta`(`venta_id` ASC),
    INDEX `idx_garantias_pago_estado_fecha`(`estado` ASC, `creada_en` ASC),
    PRIMARY KEY (`id` ASC)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `garantias_pago`
ADD CONSTRAINT `fk_garantias_pago_venta`
FOREIGN KEY (`venta_id`) REFERENCES `ventas`(`id`)
ON DELETE RESTRICT ON UPDATE RESTRICT;
