SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO





-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Lot를 폐기한다
-- ======================================================================
-- EXEC dbo.Lot_Lotout_Save 'L23010024', GETDATE(), '이승훈'
CREATE OR ALTER PROCEDURE [dbo].[Lot_Lotout_Save](
	@Lot			varchar(50),
	@CurrentTime	datetime,
	@EventUser		varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

		UPDATE dbo.Lot
		SET	LotStatus = 'LOTOUT'
			,EndTime = @CurrentTime
			,DefectQty = InputQty
			,CurrentQty = 0
			,PrevProcessTime = @CurrentTime
			,EventTime = @CurrentTime
			,EventUser = @EventUser
		WHERE Lot= @Lot

	return 0
END
GO
