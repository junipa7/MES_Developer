SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO



-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	SpecResult Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.SpecResult_Save 'L23010025', 8, '100,21,NG,101,A,NG', '이승훈'
CREATE OR ALTER PROCEDURE [dbo].[SpecResult_Save](
	 @Lot		varchar(50)
	,@Seq		smallint
	,@SpecInfo	varchar(8000)
	,@EventUser	varchar(50)

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE @SpecList table(
		Spec			varchar(50),
		Result			varchar(50),
		Judgment		varchar(50)
		)
	DECLARE  @CurrentTime	datetime
			,@Management	varchar(50)
			,@RoutingNo		int
			,@Process		smallint
			,@Spec			smallint


    DECLARE @TranCounter INT;  
    SET @TranCounter = @@TRANCOUNT;  

	SET @CurrentTime = GETDATE()

	SELECT @Management = Management, @RoutingNo = RoutingNo FROM dbo.Lot WITH(NOLOCK) WHERE Lot = @Lot
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.SpecResult_Save : Lot(%s)가 존재하지 않습니다.', 16, -1, @Lot)
		return -10
	end

	SELECT @Process = Process FROM dbo.RoutingProcess WITH(NOLOCK) WHERE RoutingNo = @RoutingNo
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.SpecResult_Save : RoutingNo(%d)가 존재하지 않습니다.', 16, -1, @RoutingNo)
		return -20
	end

	--문자열 불량정보를 테이블형태로 변환하여 임시테이블로 저장
	INSERT INTO @SpecList
	SELECT SUBSTRING(value, 1, CHARINDEX(',', value)-1) AS Spec
		,SUBSTRING(value, CHARINDEX(',', value) + 1,CHARINDEX(',', value,CHARINDEX(',', value)+1)-CHARINDEX(',', value)-1) AS Result
		,SUBSTRING(value, CHARINDEX(',', value,CHARINDEX(',', value) + 1) + 1, LEN(value)) AS Judgment
	FROM STRING_SPLIT(@SpecInfo, ';') 


	SELECT TOP 1 @Spec = a.Spec
	FROM @SpecList a
		LEFT JOIN dbo.ManagementSpec b on b.Management = @Management AND b.Process = @Process AND b.Spec = a.Spec
	WHERE b.Management is null
	IF @@ROWCOUNT = 1
	begin
		raiserror('dbo.SpecResult_Save : 잘못 지정된 사양코드(%d)가 있습니다.', 16, -1, @Spec)
		return -30
	end


	BEGIN TRY
		IF @TranCounter = 0
			BEGIN TRANSACTION

		--없으면 새로추가
		INSERT INTO dbo.SpecResult
		SELECT @Lot, @Seq, d.Spec, d.Result, d.Judgment, @CurrentTime, @EventUser
		FROM @SpecList d
			Join Spec s ON s.Spec = d.Spec
		WHERE NOT EXISTS (SELECT * FROM dbo.SpecResult WHERE Lot = @Lot AND Seq = @Seq AND Spec = d.Spec)

		--기존에 있으면 변경
		UPDATE dbo.SpecResult
		SET Result = d.Result
			,Judgment = d.Judgment
			,EventTime = @CurrentTime
			,EventUser = @EventUser
		FROM dbo.SpecResult sr
			Join @SpecList d ON d.Spec = sr.Spec
		WHERE sr.Lot = @Lot AND sr.Seq = @Seq

		IF @TranCounter = 0
			COMMIT TRANSACTION
		return 0

	END TRY
	BEGIN CATCH
		Declare @ErrorMessage NVARCHAR(4000);
		Declare @ErrorSeverity INT;
		Declare @ErrorState INT;

		SELECT @ErrorMessage = ERROR_MESSAGE(), @ErrorSeverity = ERROR_SEVERITY(), @ErrorState = ERROR_STATE();

		IF @TranCounter = 0
			ROLLBACK TRANSACTION

		RAISERROR (@ErrorMessage, @ErrorSeverity, @ErrorState);
		return -999
	END CATCH;
END
GO
