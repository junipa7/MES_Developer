SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO





-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Lot정보를 조회한다
-- ======================================================================
-- EXEC dbo.Lot_Status_Save 'L23010024',4,10005,22,GETDATE(),'이승훈'
CREATE OR ALTER PROCEDURE [dbo].[Lot_Status_Save](
	@Lot			varchar(50),
	@Seq			smallint,
	@RoutingNo		int,
	@DefectQty		int,
	@CurrentTime	datetime,
	@EventUser		varchar(50)

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE  @LotStatus varchar(50)
			,@EndTime datetime

	IF @RoutingNo=99999
	begin
		SET @LotStatus = '종료'
		SET @EndTime = @CurrentTime
	end
	ELSE
	begin
		SET @LotStatus = '진행'
		SET @EndTime = 0
	end

	IF @Seq = 0
		-- 최초공정 투입이 취소되면 Lot 초기화
		UPDATE dbo.Lot
		SET	Seq = 1
			,RoutingNo = @RoutingNo
			,LotStatus = '생성'
			,EndTime = 0
			,DefectQty = 0
			,CurrentQty = 0
			,PrevProcessTime = @CurrentTime
			,EventTime = @CurrentTime
			,EventUser = @EventUser
		WHERE Lot= @Lot
	ELSE
	begin
		IF @RoutingNo=99999
		begin
			SET @LotStatus = '종료'
			SET @EndTime = @CurrentTime
		end
		ELSE
		begin
			SET @LotStatus = '진행'
			SET @EndTime = 0
		end

		--현재수량이 없으면 Lot를 폐기처리 한다
		UPDATE dbo.Lot
		SET	Seq = @Seq
			,RoutingNo = @RoutingNo
			,LotStatus = @LotStatus
			,EndTime = @EndTime
			,DefectQty = DefectQty + @DefectQty
			,CurrentQty = CurrentQty - @DefectQty
			,PrevProcessTime = @CurrentTime
			,EventTime = @CurrentTime
			,EventUser = @EventUser
		WHERE Lot= @Lot
	end

	return 0
END
GO
