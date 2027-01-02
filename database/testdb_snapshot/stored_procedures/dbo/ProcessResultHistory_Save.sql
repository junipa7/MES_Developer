SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	ProcessResultHistory Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.ProcessResultHistory_Save 'DELETE', 'L23010025', 14 
CREATE OR ALTER PROCEDURE [dbo].[ProcessResultHistory_Save](
	 @Event		varchar(50)
	,@Lot		varchar(50)
	,@Seq		smallint
)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE @SaveType varchar(50)

	INSERT INTO dbo.ProcessResultHistory (
			[Event]		,Lot		,Seq		,RoutingNo		,Process
			,RepeatSeq	,Work		,PlanTime	,InputTime		,FinishTime
			,InputQty	,DefectQty	,ResultQty	,Machine		,StopTime
			,EventTime	,EventUser)
	SELECT	@Event		,Lot		,Seq		,RoutingNo		,Process
			,RepeatSeq	,Work		,PlanTime	,InputTime		,FinishTime
			,InputQty	,DefectQty	,ResultQty	,Machine		,StopTime
			,EventTime	,EventUser
	FROM dbo.ProcessResult WITH(NOLOCK)
	WHERE Lot = @Lot
	AND Seq = @Seq
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.ProcessResultHistory_Save : 이력저장 에러 발생[Lot = %s, Seq = %d]', 16, -1, @Lot,@Seq)
		return -10
	end
	return 0
END
GO
