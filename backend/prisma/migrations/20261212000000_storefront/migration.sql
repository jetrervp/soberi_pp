-- DropForeignKey
ALTER TABLE "Good" DROP CONSTRAINT "Good_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_userId_fkey";

-- AlterTable
ALTER TABLE "Store" ADD COLUMN     "destinationCities" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "draftBlocks" JSONB,
ADD COLUMN     "liveBlocks" JSONB,
ADD COLUMN     "origin" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "payment" TEXT NOT NULL DEFAULT 'arrival',
ADD COLUMN     "paymentUrl" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "revision" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "setupStep" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Good" ADD COLUMN     "archived" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pooledSizes" TEXT[] DEFAULT ARRAY[]::TEXT[],
ALTER COLUMN "categoryId" DROP NOT NULL,
ALTER COLUMN "price" SET DATA TYPE DECIMAL(14,2);

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "buyerEmail" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "history" JSONB,
ADD COLUMN     "house" TEXT,
ADD COLUMN     "paymentLink" TEXT,
ADD COLUMN     "requestKey" TEXT,
ADD COLUMN     "street" TEXT,
ADD COLUMN     "trackingToken" TEXT,
ALTER COLUMN "userId" DROP NOT NULL,
ALTER COLUMN "totalPrice" SET DATA TYPE DECIMAL(14,2);

-- AlterTable
ALTER TABLE "OrderItem" ALTER COLUMN "price" SET DATA TYPE DECIMAL(14,2);

-- CreateIndex
CREATE UNIQUE INDEX "Order_requestKey_key" ON "Order"("requestKey");

-- CreateIndex
CREATE UNIQUE INDEX "Order_trackingToken_key" ON "Order"("trackingToken");

-- AddForeignKey
ALTER TABLE "Good" ADD CONSTRAINT "Good_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "GoodCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
