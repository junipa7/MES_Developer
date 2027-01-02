SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	구분자중 하나의 값을 반환한다
-- ======================================================================
-- EXEC dbo.One_Select '작업자', '이승훈'
-- EXEC dbo.One_Select '설비명', 'M0001'
CREATE OR ALTER PROCEDURE [dbo].[One_Select](
	@Gubun	 varchar(50),
	@Value	 varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	IF @Gubun = '로트번호'
		SELECT TOP 1 [Lot] FROM dbo.Lot WITH(NOLOCK) WHERE Lot = @Value
	ELSE IF @Gubun = '설비명'
		SELECT TOP 1 [Name] FROM dbo.Machine WITH(NOLOCK) WHERE Machine = @Value
	ELSE IF @Gubun = '사원번호'
		SELECT TOP 1 [Employee] FROM dbo.Employee WITH(NOLOCK) WHERE [Name] = @Value
	ELSE IF @Gubun = '창고명'
		SELECT TOP 1 [Name] FROM dbo.WhereHouse WITH(NOLOCK) WHERE WhereHouse = @Value
	ELSE IF @Gubun = '자재명'
		SELECT TOP 1 [Name] FROM dbo.Material WITH(NOLOCK) WHERE Material = @Value
	ELSE IF @Gubun = '알람명'
		SELECT TOP 1 [Name] FROM dbo.Alarm WITH(NOLOCK) WHERE Alarm = @Value
	ELSE IF @Gubun = '업그래이드'
		SELECT TOP 1
			'Private Const ThisModuleVersion As Integer = ' + cast(h.Version as varchar(50)) + char(10) + char(13) + h.Data
		FROM dbo.UpgradeMaster m WITH(NOLOCK)
			JOIN dbo.UpgradeHistory h WITH(NOLOCK) ON h.HistoryID = m.historyID
		WHERE m.FileName = @Value
	ELSE IF @Gubun = '업그래이드이력조회'
		SELECT TOP 1 Data
		FROM dbo.UpgradeHistory WITH(NOLOCK)
		WHERE HistoryID = @Value

	return 0
END
GO
