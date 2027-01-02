SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO


-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	지정된 Lot, 공정을 완료입력 처리 합니다.
-- ======================================================================
-- EXEC dbo.Lot_Machine_Run 'M11130', 30, '완료', '2023-01-01', '이승훈'
CREATE OR ALTER PROCEDURE [dbo].[Lot_Machine_Run](
	@Machine			varchar(50),
	@Process			smallint,
	@Work				varchar(50),
	@EventTime			datetime,
	@EventUser			varchar(50) = 'SYSTEM'

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE  @Status		varchar(50)
			,@ChkProcess	smallint

	SELECT @ChkProcess = Process, @Status = [Status] FROM dbo.Machine WITH(NOLOCK) WHERE Machine = @Machine
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Lot_Machine_Run : 존재하지 않는 설비코드[Machine = %s]', 16, -1, @Machine)
		return -10
	end

	IF @Status ='STOP'
	begin
		raiserror('dbo.Lot_Machine_Run : 작업할수 없는 설비상태입니다.[Status = %s]', 16, -1, @Status)
		return -20
	end

	IF @Process <> @ChkProcess
	begin
		raiserror('dbo.Lot_Machine_Run : 설비가 작업할수 없는 공정을 지정했습니다.[Process = %d]', 16, -1, @Process)
		return -30
	end

	IF @Work = '완료'
		SET @Status = 'WAIT'
	ELSE IF @Work = '시작'
		SET @Status = 'RUN'

	UPDATE dbo.Machine
	SET [Status] = @Status
	WHERE Machine = @Machine
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Lot_Machine_Run : 설비상태 갱신에러[Machine = %s, Status = %s]', 16, -1, @Machine, @Status)
		return -40
	end

	return 0


END
GO
