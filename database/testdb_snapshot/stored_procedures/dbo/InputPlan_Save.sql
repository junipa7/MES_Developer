SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	InputPlan Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.InputPlan_Save 0, '2023-01-01','HP22120001', 500, '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[InputPlan_Save](
	@PlanID		smallint,
	@Plandate	varchar(50),
	@Management varchar(50),
	@Status		varchar(50),
	@PlanQty	int,
	@ResultQty	int,
	@EventTime	datetime,
	@EventUser	varchar(50) = 'SYSTEM'
)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE @CurrentTime datetime
	DECLARE @MngCheck varchar(50)
	DECLARE @CheckQty int

	SET @CurrentTime = GETDATE()

	IF (SELECT COUNT(*) FROM dbo.Management WITH(NOLOCK) WHERE Management = @Management ) = 0 
	begin
		raiserror('InputPlan_Save : 관리번호 지정 오류[Management = %s]', 16, -1, @Management)
		return -10
	end

	--UPDATE를 위하여 Data를 가져오는것은 트랜잭션의 영향을 받아야 하기 때문에 WITH(NOLOCK) 사용금지
	SELECT @MngCheck = Management, @CheckQty=ResultQty FROM dbo.InputPlan WHERE PlanID = @PlanID
	IF @@ROWCOUNT = 0
		INSERT INTO dbo.InputPlan (PlanDate,Management,[Status],PlanQty,ResultQty,EventTime,EventUser)
		VALUES (@Plandate, @Management, '계획수립', @PlanQty, 0, @CurrentTime,@EventUser );  
	else
		UPDATE dbo.InputPlan
		SET PlanQty = @PlanQty,
			[Status] = iif(@CheckQty >= @PlanQty,'생산완료',[Status]),
			EventTime = @CurrentTime,
			EventUser = @EventUser
		WHERE PlanID = @PlanID

	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Process_Save : 저장 에러 발생[PlanID = %d]', 16, -1, @PlanID)
		return -20
	end

	return 0
END
GO
