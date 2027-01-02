SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO


-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	지정된 Lot, 공정의을 완료처리를 취소합니다.
-- ======================================================================
-- EXEC dbo.Lot_Machine_Cancel 'M0001', 10002, '2023-01-01', '이승훈'
CREATE OR ALTER PROCEDURE [dbo].[Lot_Machine_Cancel](
	@Machine		varchar(50),
	@RoutingNo	int,
	@EventTime	datetime,
	@EventUser	varchar(50) = 'SYSTEM'

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE  @PrevWork		varchar(50)
			,@Status		varchar(50)
			,@PrevRoutingNo	int

	SELECT TOP 1 @PrevRoutingNo =  PrevNo FROM dbo.RoutingProcess WITH(NOLOCK) WHERE RoutingNo = @RoutingNo
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Lot_Machine_Cancel : Routing 테이블에 해당 RoutingNo(%d)가 없습니다.', 16, -1, @RoutingNo)
		return -10
	end

	--실적취소된 공정의 이전공정의 Work를 읽어옴.
	SELECT @PrevWork = ISNULL(Work, '완료') FROM dbo.RoutingProcess WITH(NOLOCK) WHERE RoutingNo = @PrevRoutingNo


	IF @PrevWork = '완료'
		SET @Status = 'WAIT'
	ELSE IF @PrevWork = '시작'
		SET @Status = 'RUN'

	UPDATE dbo.Machine SET Status = @Status WHERE Machine = @Machine
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Lot_Machine_Cancel : 설비상태 갱신에러[Machine = %s, Process = %s]', 16, -1, @Machine, @Status)
		return -40
	end
	return 0

END
GO
