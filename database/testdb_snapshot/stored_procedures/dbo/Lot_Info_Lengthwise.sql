SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO





-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Lot정보를 조회한다
-- ======================================================================
-- EXEC dbo.Lot_Info_Lengthwise 'L23010001'
CREATE OR ALTER PROCEDURE [dbo].[Lot_Info_Lengthwise](
	 @Lot				varchar(50)
	,@CurrentProcess	smallint = 0 OUTPUT
)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE @RepeatSeq smallint
	DECLARE @Seq smallint
	DECLARE @Routing int
	DECLARE @RoutingNo int
	DECLARE @Work varchar(50)
	DECLARE @Factory varchar(50)
	DECLARE @Line varchar(50)
	DECLARE @Management varchar(50)
	DECLARE @PlanID varchar(50)
	DECLARE @LotStatus varchar(50)

	DECLARE @StartTime datetime
	DECLARE @PlanTime datetime
	DECLARE @EndTime datetime

	DECLARE @InputQty int
	DECLARE @DefectQty int
	DECLARE @CurrentQty int

	DECLARE @Name varchar(50)
	DECLARE @Type varchar(50)
	DECLARE @Judgment varchar(50)

	SELECT	@Seq = Seq
			,@RoutingNo = RoutingNo
			,@Factory = Factory
			,@Line = Line
			,@Management = Management
			,@PlanID = PlanID
			,@LotStatus = LotStatus
			,@StartTime = StartTime
			,@PlanTime = PlanTime
			,@EndTime = EndTime
			,@InputQty = InputQty
			,@DefectQty = DefectQty
			,@CurrentQty = CurrentQty
	FROM dbo.Lot L WITH(NOLOCK)
	WHERE Lot = @Lot

	SELECT @Routing = Routing
	FROM dbo.Management WITH(NOLOCK)
	WHERE Management = @Management

	SELECT	@CurrentProcess = Process
			,@Work = Work
	FROM dbo.RoutingProcess WITH(NOLOCK)
	WHERE RoutingNo = @RoutingNo

	SELECT @RepeatSeq = MAX(RepeatSeq)
	FROM dbo.ProcessResult  WITH(NOLOCK)
	WHERE Lot = @Lot and Process = @CurrentProcess

	SELECT	@Name = [Name]
			,@Type = [Type]
	FROM dbo.Process WITH(NOLOCK) WHERE Process = @CurrentProcess

	SET @Judgment = dbo.LotSpecJudgment(@Lot)

	IF @Seq is NULL SET @Seq = 1
	IF @CurrentProcess is NULL SET @CurrentProcess = 0
	IF @RepeatSeq is NULL SET @RepeatSeq = 1

	IF @RoutingNo = 99999
	begin
		SET @CurrentProcess = 999
		SET @Work = '작업완료'
		SET @Name = '창고'
		SET @Type = '입고'
	end

	SELECT cast(@Factory as varchar(50)) + '공장 '+cast(@Line as varchar(50)) + ' Line' as XXX
	UNION ALL SELECT cast(@Management as varchar(50))
	UNION ALL SELECT cast(@PlanID as varchar(50))
	UNION ALL SELECT cast(@CurrentProcess as varchar(50))
	UNION ALL SELECT @Name
	UNION ALL SELECT cast(@RepeatSeq as varchar(50))
	UNION ALL SELECT @Type
	UNION ALL SELECT @Judgment
	UNION ALL SELECT @Work
	UNION ALL SELECT cast(@Seq as varchar(50))
	UNION ALL SELECT cast(@RoutingNo as varchar(50))
	UNION ALL SELECT @LotStatus
	UNION ALL SELECT CONVERT(varchar(50), @StartTime, 20)
	UNION ALL SELECT CONVERT(varchar(50), @PlanTime, 20)
	UNION ALL SELECT CONVERT(varchar(50), @EndTime, 20)
	UNION ALL SELECT cast(@InputQty as varchar(50))
	UNION ALL SELECT cast(@DefectQty as varchar(50))
	UNION ALL SELECT cast(@CurrentQty as varchar(50))

	return 0
END
GO
