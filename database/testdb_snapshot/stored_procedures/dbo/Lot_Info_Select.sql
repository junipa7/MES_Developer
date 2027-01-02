SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Lot정보를 조회한다
-- ======================================================================
-- EXEC dbo.Lot_Info_Select 'L23010001'
CREATE OR ALTER PROCEDURE [dbo].[Lot_Info_Select](
	@Lot	varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON
		DECLARE @CurrentProcess smallint
				,@Work			varchar(50)

		EXEC dbo.Lot_Info_Lengthwise @Lot, @CurrentProcess OUTPUT


		--SELECT L.Factory, L.Line, L.Management, L.PlanID, L.CurrentProcess, P.name, L.RepeatSeq
		--		, L.LotStatus, L.StartTime, L.PlanTime, L.EndTime, L.InputQty, L.DefectQty, L.CurrentQty
		--FROM dbo.Lot L WITH(NOLOCK)
		--	Join dbo.Process P WITH(NOLOCK) ON P.Process = L.CurrentProcess
		--WHERE Lot = @Lot

		--완료입력일때만 불량을 입력받기 위하여 불량 코드를 출력한다.
		SELECT	  SortSeq as [No]
				, Defect
				, [Name]
				, 0 as Qty
		FROM dbo.Defect WITH(NOLOCK)
		WHERE Process = @CurrentProcess
		ORDER By SortSeq

		--SELECT ROW_NUMBER() OVER(ORDER BY D.SortSeq ASC) as [No], DR.Defect, D.Name, DR.Qty
		--FROM dbo.DefectResult DR
		--	JOIN dbo.Defect D WITH(NOLOCK) ON D.Defect = DR.Defect
		--WHERE DR.Lot = @Lot


		--생산이력이 있는 실적
		SELECT
			  PR.Seq
			, PR.Process
			, P.[Name] as ProcessName
			, PR.RepeatSeq
			, PR.Work
			, PR.Machine
			, M.[Name] as MachineName
			, PR.PlanTime
			, PR.FinishTime
			, PR.InputQty
			, PR.DefectQty
			, PR.ResultQty
		FROM dbo.ProcessResult PR WITH(NOLOCK)
			Join dbo.Process P WITH(NOLOCK) ON P.Process = PR.Process
			LEFT Join dbo.Machine M WITH(NOLOCK) ON M.Machine = PR.Machine
		WHERE PR.Lot = @Lot

		union all

		-- 생산이 진행 예정
		SELECT
			  RP.RoutingNo
			, RP.Process
			, P.Name
			, 1 as RepeatSeq
			, RP.Work
			, '' as Machine
			, '' as MachineName
			, Dateadd(minute, RP.PlanLeadTime
			, L.StartTime) as PlanTime
			, 0 as FinishTime
			, 0 as InputQty
			, 0 as DefectQty
			, 0 as ResultQty
		FROM dbo.Lot L WITH(NOLOCK)
			Join dbo.RoutingProcess RP WITH(NOLOCK) ON RP.RoutingNo >= L.RoutingNo
						AND RP.Routing = (SELECT TOP 1 Routing FROM dbo.Management WITH(NOLOCK)
											WHERE Management = L.Management)
			Join dbo.Process P WITH(NOLOCK) ON P.Process = RP.Process
		WHERE L.Lot = @Lot


	return 0
END
GO
